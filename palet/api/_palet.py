"""The AI helper behind Palet's /api addresses. The Vercel functions in this folder and tools/serve_app.py both use it.

The AI key comes from GROQ_API_KEY (the Vercel project settings, or a .env file on your computer) and never goes to the phone.
If there is no key, the app uses its pretend AI instead. Vercel does not turn files that start with an underscore into addresses.
"""
import hmac
import json
import os
import re
import threading
import time
import traceback
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = "openai/gpt-oss-120b"
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
MAX_CALLS_PER_HOUR = 120  # a limit, so a shared link cannot create a big bill
MAX_CODE_TRIES_PER_HOUR = 60  # wrong access codes an hour from one visitor, so nobody can find the code by guessing
MAX_BODY_BYTES = 64_000  # a full journal is a few KB, so a bigger request is not read
MAX_ANSWER_CHARS = 4000  # about 700 words for one answer, far more than any tester wrote
AI_ATTEMPTS = 3  # tries for one AI call when the AI is busy or sends back broken JSON
AI_TIMEOUT = 60  # seconds to wait for one AI reply
FOLLOWUP_TRIES = 3  # new questions asked for before a prepared one is used
OPENING_TRIES = 2
POINTS_TRIES = 3
ANALYSIS_SEEDS = (11, 12, 13)  # three readings of the same journal, each one repeatable
POINT_WORDS = {"shared": 32, "different": 32, "ask": 14}  # the prompt asks for 30, 30 and 14. Two words of slack on the first two

KEYWORDS = {
    "personality": ["Warm", "Playful", "Calm", "Expressive", "Reserved"],
    "coreValues": ["Caring", "Honest", "Teamwork", "Growth", "Stability"],
    "hobbies": ["Creative", "Curious", "Active", "Outdoorsy", "Sociable"],
    "tastes": ["Cozy", "Vibrant", "Nostalgic", "Earthy", "Urban"],
    "lifestyle": ["SlowPaced", "Spontaneous", "Planned", "Homebody", "Outgoing"],
    "futurePlans": ["LongTerm", "FamilyMinded", "CareerDriven", "Explorer", "HomeBuilder"],
}
# used when the AI cannot give a good follow-up question. Each one needs a few sentences to answer.
BACKUP_QUESTIONS = {
    "personality": "When a plan goes a bit wrong, how do you usually handle that moment?",
    "coreValues": "Think of a small moment when someone earned your trust. What happened?",
    "hobbies": "When nobody expects anything from you, how do you like to spend the time, and why?",
    "tastes": "Tell me about a place, song or food that always lifts your mood. Why does it work for you?",
    "lifestyle": "Walk me through a really good ordinary weekday, from morning to night.",
    "futurePlans": "How do you hope your life will look in a few years, and how are you getting there?",
}
# questions that can be answered with one word, a name or a short list, like "What's a dish you love?".
# If the AI writes one of these, it is asked again.
SHORT_ANSWER = re.compile(r"(?i)\b(what['’]?s an?|what is an?|what['’]?s one|what is one|what are some|what kind of|which|favou?rite|name one)\b")


def needs_sentences(question):
    return not SHORT_ANSWER.search(question)


# words that show up in many answers, so sharing them does not mean the same topic
COMMON_WORDS = {"about", "after", "always", "before", "could", "every", "friend", "friends", "have", "home", "just",
                "like", "make", "morning", "people", "really", "some", "that", "them", "then", "there", "they", "thing",
                "things", "this", "time", "usually", "weekend", "what", "when", "where", "which", "with", "would", "your"}


def topic_words(text):
    # the main words of a phrase, with simple endings cut off, so "playing chef" and "play chef" match
    words = set()
    for word in re.findall(r"[a-z]+", text.lower()):
        for ending in ("ing", "ed", "es", "s"):
            if word.endswith(ending) and len(word) - len(ending) >= 4:
                word = word[: -len(ending)]
                break
        if len(word) >= 4 and word not in COMMON_WORDS:
            words.add(word)
    return words


def repeats_topic(refers, used):
    # True if the new question starts from the same thing as an earlier follow-up
    new = topic_words(refers)
    return any(new & topic_words(old) for old in used)


FIXED_OPENING = "You both have something in common here."
# words that claim too much for two people who have only just matched. Whole words only, so "whenever" still passes
BANNED_IN_OPENING = re.compile(r"(?i)\b(together|always|never|everything|above all|above your own)\b")
# words the points card must not use (prompts/points.md): no "you are a good match" or scores, and no children,
# family, health, religion, politics, money, looks or sexual orientation. If a point uses one, the AI is asked again
BANNED_IN_POINTS = re.compile(
    r"(?i)\b(good match|great match|perfect|compatib\w*|meant to be|soul ?mates?|scores?|rank\w*"
    r"|kids?|child|children|son|daughters?|mum|mom|dad|parents?|famil(y|ies)"
    r"|health\w*|illness|religio\w*|church|god|pray\w*|politic\w*|money|salary"
    r"|pretty|handsome|beautiful|gorgeous|gay|lesbian|bisexual)\b")


def no_dashes(text):
    """People rarely type long dashes on a phone, so they read as AI writing. A dash between two parts of a
    sentence becomes a comma, and a dash right before the end or an emoji just goes away."""
    text = re.sub(r"\s*[\u2014\u2013]\s*|\s+-\s+", ", ", text)  # long dashes, and a lone - between words
    text = re.sub(r",\s*([,.!?])", r"\1", text)
    text = re.sub(r",\s*$", "", text)
    text = re.sub(r",\s+(?=[\U0001F300-\U0001FAFF])", " ", text)
    return text.strip()


def read_env():
    values = {}
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text().splitlines():
            if "=" in line and not line.startswith("#"):
                name, value = line.split("=", 1)
                values[name.strip()] = value.strip().strip('"').strip("'")  # KEY="value" works too
    return values


ENV = {**read_env(), **os.environ}
API_KEY = ENV.get("GROQ_API_KEY", "")
ACCESS_CODE = ENV.get("PALET_ACCESS_CODE", "")
ai_calls = []  # times of recent AI calls
wrong_codes = {}  # times of recent wrong access codes, per visitor address
limit_lock = threading.Lock()


class LimitReached(Exception):
    """An hourly limit is used up."""


class TooLarge(Exception):
    """A request body is bigger than MAX_BODY_BYTES, so it is refused without being read."""


def prompt(name):
    return (ROOT / "prompts" / f"{name}.md").read_text()


def meanings():
    """The one-line meaning of each keyword, taken from the analysis prompt."""
    found = {}
    for line in prompt("analysis").splitlines():
        match = re.match(r"- (\w+): (.+)", line)
        if match:
            found[match.group(1)] = match.group(2)
    return found


def recent(times):
    """Drops times older than an hour. Call it while holding limit_lock."""
    now = time.time()
    times[:] = [t for t in times if now - t < 3600]
    return now


def count(times, limit):
    """Counts one more AI call toward the hourly limit."""
    with limit_lock:
        now = recent(times)
        if len(times) >= limit:
            raise LimitReached
        times.append(now)


def visitor(headers):
    """The visitor's address. On Vercel, X-Real-IP is set by Vercel itself, so a visitor cannot fake it."""
    forwarded = headers.get("X-Forwarded-For", "").split(",")[0]
    return (headers.get("X-Real-IP") or forwarded).strip() or "local"


def code_ok(code, headers):
    """Checks an access code. Only wrong codes are counted, and per visitor, so a guesser locks out only themselves.
    Once one visitor has too many wrong codes in an hour, their checks are refused before the code is compared."""
    who = visitor(headers)
    with limit_lock:
        times = wrong_codes.get(who, [])
        recent(times)
        if len(times) >= MAX_CODE_TRIES_PER_HOUR:
            raise LimitReached
    # compare_digest takes the same time for any guess, so the time of the answer gives no hint about the code
    if hmac.compare_digest(str(code).strip().encode(), ACCESS_CODE.encode()):
        return True
    with limit_lock:
        now = time.time()
        for old in [key for key, seen in wrong_codes.items() if not seen or now - seen[-1] >= 3600]:
            del wrong_codes[old]  # forget visitors with no wrong code in the last hour
        wrong_codes.setdefault(who, []).append(now)
    return False


def texts(data, key, limit, most):
    """A list of short strings from the request, so one request cannot send the AI a whole book."""
    items = data.get(key) if isinstance(data, dict) else None
    return [str(item)[:limit] for item in (items if isinstance(items, list) else [])][:most]


def ask_ai(system, user, temperature, seed=None):
    count(ai_calls, MAX_CALLS_PER_HOUR)
    body = {"model": MODEL, "temperature": temperature, "response_format": {"type": "json_object"},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
    if seed is not None:
        body["seed"] = seed
    request = urllib.request.Request(GROQ_URL, data=json.dumps(body).encode(), headers={
        "Authorization": f"Bearer {API_KEY}", "Content-Type": "application/json", "User-Agent": "palet-app/1.0"})
    for attempt in range(AI_ATTEMPTS):
        try:
            with urllib.request.urlopen(request, timeout=AI_TIMEOUT) as response:
                return json.loads(json.load(response)["choices"][0]["message"]["content"])
        except urllib.error.HTTPError as error:
            if error.code != 429 and error.code < 500:
                raise
            wait = 2 * (attempt + 1)  # busy or down: wait a little longer each time
        except (json.JSONDecodeError, KeyError):
            wait = 1
        if attempt < AI_ATTEMPTS - 1:
            time.sleep(wait)
    raise RuntimeError("the AI did not answer")


def follow_up(data):
    answers = texts(data, "answers", MAX_ANSWER_CHARS, 3)
    text = "\n".join(answers)
    skip = texts(data, "skip", 20, len(KEYWORDS))
    used = texts(data, "used", 200, 2)
    user = (f"Question: {str(data.get('question', ''))[:400]}\nSkip list: {', '.join(skip) or 'none'}\n"
            + (f"Already asked about (start from a different phrase): {' | '.join(used)}\n" if used else "")
            + f"Answers so far:\n{text}")
    for _ in range(FOLLOWUP_TRIES):
        result = ask_ai(prompt("followup"), user, 0.7)
        refers = result.get("refersTo", "")
        question = result.get("question") or ""
        if (question and needs_sentences(question) and refers and refers in text
                and not repeats_topic(refers, used) and result.get("category") in KEYWORDS):
            return {"question": result["question"], "refersTo": refers, "category": result["category"]}
    left = [c for c in KEYWORDS if c not in skip] or list(KEYWORDS)
    return {"question": BACKUP_QUESTIONS[left[0]], "refersTo": "", "category": left[0]}


def analyse_once(answers, seed):
    text = " ".join(answers)
    result = ask_ai(prompt("analysis"), "\n\n".join(answers), 0.3, seed)
    clean = {}
    for category, allowed in KEYWORDS.items():
        rows = (result.get("categories") or {}).get(category) or []
        clean[category] = [r for r in rows if isinstance(r, dict) and r.get("keyword") in allowed
                           and r.get("score") in (1, 2, 3) and r.get("words") and r["words"] in text][:2]
        if not clean[category]:
            clean[category] = [{"keyword": allowed[0], "score": 1, "words": text[:40]}]
    tags = [t for t in result.get("tags", []) if isinstance(t, str) and t.startswith("#")][:3]
    return {"schemaVersion": 2, "tags": tags, "categories": clean}


def analyse(data):
    answers = texts(data, "answers", MAX_ANSWER_CHARS, 3)
    # three runs at the same time. The phone keeps what most of them agree on
    with ThreadPoolExecutor(3) as pool:
        runs = list(pool.map(lambda seed: analyse_once(answers, seed), ANALYSIS_SEEDS))
    return {"runs": runs}


def opening_line_ok(line):
    words = line.split()
    return (line.startswith("You both") and len(words) <= 15 and "?" not in line and "#" not in line
            and not BANNED_IN_OPENING.search(line))


def opening(data):
    keyword, category = str(data.get("keyword", "")), str(data.get("category", ""))
    if keyword not in KEYWORDS.get(category, []):
        return {"line": FIXED_OPENING}  # only the 30 keywords are ever sent, so anything else never reaches the AI
    meaning = meanings().get(keyword, "")
    user = f"Shared keyword: {keyword}\nCategory: {category}\nMeaning: {meaning}"
    for _ in range(OPENING_TRIES):
        line = no_dashes((ask_ai(prompt("icebreaker"), user, 0.7).get("line") or "").strip())
        if opening_line_ok(line):
            # the prepared question comes right after, so the line must end like a sentence
            return {"line": line if line[-1] in ".!" else line + "."}
    return {"line": FIXED_OPENING}


def copies_journal(text, journals):
    """True if the text copies five or more words in a row from a journal."""
    words = re.findall(r"[a-z']+", text.lower())
    source = " " + " ".join(re.findall(r"[a-z']+", journals.lower())) + " "
    return any(" " + " ".join(words[i:i + 5]) + " " in source for i in range(len(words) - 4))


def points_ok(points, journals):
    if not isinstance(points, list) or [p.get("kind") for p in points if isinstance(p, dict)] != ["shared", "different", "ask"]:
        return False
    for point in points:
        text = (point.get("text") or "").strip()
        if not text or len(text.split()) > POINT_WORDS[point["kind"]] or BANNED_IN_POINTS.search(text):
            return False
        if point["kind"] == "ask" and ("?" in text or re.search(r"\byou(r|'ve|'re|’ve|’re)?\b", text, re.IGNORECASE)):
            return False  # the ask point is about the other person, so it never says "you"
        if copies_journal(text, journals):
            return False
    return True


# The prompt asks the ask point to start with a small word like these. Only these lose their capital
# after "Ask {name} about", so a name such as "London" or "I" keeps it
SMALL_STARTS = {"a", "an", "the", "her", "his", "their", "them", "how", "what", "why", "when", "where", "who",
                "that", "this", "these", "those", "one", "some", "any", "all"}


def tidy_point(point):
    """The ask point comes after "Ask {name} about", so it starts small and ends with a period."""
    text = no_dashes(point["text"].strip())
    if point["kind"] != "ask":
        return text
    text = re.sub(r"^(ask|chat)( \w+)? about\s+", "", text, flags=re.IGNORECASE).rstrip(".!")
    if not text:
        return text
    if text.split()[0].lower() in SMALL_STARTS:
        text = text[0].lower() + text[1:]
    return text + "."


def points(data):
    name = str(data.get("name", ""))[:40]
    mine = texts(data, "mine", 1500, 3)
    theirs = texts(data, "theirs", 1500, 3)
    user = (f"Their name: {name}\n\nYour answers:\n" + "\n".join(f"- {a}" for a in mine)
            + f"\n\n{name}'s answers:\n" + "\n".join(f"- {a}" for a in theirs))
    journals = " ".join(mine + theirs)
    for _ in range(POINTS_TRIES):
        result = ask_ai(prompt("points"), user, 0.8).get("points")
        if points_ok(result, journals):
            return {"points": [{"kind": p["kind"], "text": tidy_point(p)} for p in result]}
    # the phone then uses its own simple points
    return {"points": []}


TASKS = {"followup": follow_up, "analyse": analyse, "opening": opening, "points": points}


def answer(name, method, headers, read_body):
    """Answers one request to /api/<name>. Returns the status code and the JSON to send back."""
    if name == "config":
        if method == "GET":
            return 200, {"ai": bool(API_KEY), "needsCode": bool(ACCESS_CODE)}
        return 405, {"error": "use GET"}
    if method != "POST":
        return 405, {"error": "use POST"}
    if name == "check-code":
        if not ACCESS_CODE:
            return 200, {"ok": True}
        try:
            body = read_body()
            return 200, {"ok": code_ok(body.get("code", ""), headers)}
        except TooLarge:
            return 413, {"error": "too-large"}
        except LimitReached:
            return 429, {"error": "limit"}
    if name not in TASKS:
        return 404, {"error": "unknown"}
    if ACCESS_CODE:
        try:
            if not code_ok(headers.get("X-Palet-Code", ""), headers):
                return 403, {"error": "code"}
        except LimitReached:
            return 429, {"error": "limit"}
    if not API_KEY:
        return 503, {"error": "no-ai"}
    try:
        return 200, TASKS[name](read_body())
    except TooLarge:
        return 413, {"error": "too-large"}
    except LimitReached:
        return 429, {"error": "limit"}
    except RuntimeError as error:
        return 502, {"error": str(error)}
    except Exception:
        traceback.print_exc()  # Vercel keeps this in its logs. The request and the key are never printed
        return 502, {"error": "ai"}


def read_json(handler):
    try:
        length = int(handler.headers.get("Content-Length") or 0)
    except ValueError:
        return {}
    if length > MAX_BODY_BYTES:
        raise TooLarge
    if length < 0:
        return {}
    try:
        data = json.loads(handler.rfile.read(length) or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return {}
    return data if isinstance(data, dict) else {}  # a list or a number is treated as an empty request


def send_json(handler, status, payload):
    body = json.dumps(payload).encode()
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def make(name):
    """Gives Vercel the request handler for one address, such as make("analyse") for /api/analyse."""

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            send_json(self, *answer(name, "GET", self.headers, lambda: read_json(self)))

        def do_POST(self):
            send_json(self, *answer(name, "POST", self.headers, lambda: read_json(self)))

    return Handler
