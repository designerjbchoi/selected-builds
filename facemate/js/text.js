// Wraps each sentence in a span that wraps as one piece (see .sentence in style.css).
// That way a line never starts with the last word or two of the sentence before it.
export function writeSentences(el, text) {
  const spans = text.split(/(?<=[.!?…])\s+/).map((sentence) =>
    Object.assign(document.createElement("span"), { className: "sentence", textContent: sentence }));
  el.replaceChildren(...spans.flatMap((span, i) => (i ? [" ", span] : [span])));
}
