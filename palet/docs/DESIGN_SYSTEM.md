# Design system

Palet has one dark theme. The artworks are pastel, and on a warm near-black background they glow like pictures in a dark room, with no frames needed. Each artwork fills a 4:5 card, the shape of a portrait photo, because in Palet it takes the place of one.

I designed the system in Figma first: information architecture, then grayscale wireframes, then type and layout, then color. The final values live in code.

## tokens.css is the single source

Every color, size, space and radius is a CSS variable in [`tokens.css`](../tokens.css). Its first rule reads: "Do not type values directly. Only use the variables in this file." The file also records the contrast ratio next to each color, so a reviewer can check a pair without a tool.

`styles.css` uses these variables in 256 places. Some raw values remain. Most are see-through versions of colors (rgb with alpha) for overlays and button backgrounds. The others are the sand color around the phone frame on a laptop and the light end screen.

## Brand principles

- Words before faces
- One person at a time
- Dark text on color
- Calm, not addictive
- Accessible by default

## Colors

Each brand color has one job. Contrast is measured on the background `#13110b` unless noted.

| Token | Name | Hex | Role | Contrast |
| :--- | :--- | :--- | :--- | :--- |
| `--brand-background` | Deep Brown | `#13110b` | Screen background, and the text color on any color fill | 13.32:1 on primary, 12.43:1 on secondary, 11.18:1 on accent |
| `--brand-text` | Cream | `#fef9db` | Main text, focus ring | 17.78:1 |
| `--brand-primary` | Soft Blue | `#ccd8fe` | Main buttons, screen titles, the user's own chat bubbles | 13.32:1 |
| `--brand-secondary` | Soft Aqua | `#a2dbe8` | Selected marks, links, progress, back arrow | 12.43:1 |
| `--brand-accent` | Soft Coral | `#fcb897` | Hashtags, small labels, section titles, errors | 11.18:1 |
| `--color-surface` | | `#242117` | Cards | Edge against background is decoration only (1.17:1) |
| `--color-surface-raised` | | `#332e21` | Sheets, received messages | |
| `--color-label-secondary` | | `#bab098` | Secondary text, placeholders | 8.76:1 |
| `--color-border-input` | | `#797e91` | Edges of inputs, chips and checkboxes | 4.68:1 (3.35:1 on raised, above the 3:1 minimum for UI) |

The chat sits on the merged artwork under a 70 percent white veil, so it uses its own light set:

| Element | Value | Contrast |
| :--- | :--- | :--- |
| Top bar | `#fdccab` | Name on it 12.94:1 |
| Palet's messages | `rgb(254 228 215 / 0.95)` with text `#2e2c27`, in a serif font | 11.48:1 |
| The other person's messages | `#c7e9f1` with Deep Brown text | 14.7:1 |
| The user's messages | Soft Blue with black text | About 14.5:1 |
| Text on the veiled art | Deep Brown | 8.8:1 in the worst case |

Color rules from `tokens.css`:

- Text on a color fill is always dark. Cream on Soft Blue would fail.
- Primary, secondary and accent are never placed on top of each other. Their contrast with each other is only 1.07 to 1.19.
- Color is never the only signal. A picked chip changes from a dark fill to a light fill, a brightness difference of 10.60:1 or more. An error always has an icon and a sentence.
- Links are always underlined.
- Where three marks sit side by side, such as the start steps or waiting dots, they go coral, aqua, blue in that order.

## Type

| Token | Size / line height | Font | Use |
| :--- | :--- | :--- | :--- |
| `--text-logo` | 48 / 52 | DM Serif Display Italic, -0.025em | The "Palet" logo |
| `--text-large-title` | 34 / 41 | DM Serif Display | Screen titles |
| `--text-title-2` | 22 / 28 | DM Serif Display | The journal question, reveal text. The display font is never used below 22 px |
| `--text-headline` | 17 / 22 | System UI font (SF Pro on Apple devices) | Buttons, strong text |
| `--text-body` | 17 / 24 | System UI font | Journal text and inputs. At 16 px or more, iOS does not zoom while typing |
| `--text-subhead` | 15 / 20 | System UI font | Follow-up questions, hints |
| `--text-footnote` | 13 / 18 | System UI font | Captions. Nothing is smaller than this |

Weights are 400, 600 and 700. Palet's own chat messages use the phone's serif (New York on iPhone). This gives the app's voice a different look from any person's message.

## Spacing, shape and layout

- **Spacing:** `--space-4`, `8`, `12`, `16`, `24`, `32`. The name is the pixel value.
- **Gutter** 16 px, **grid gap** 12 px.
- **Radius:** 16 px for cards, 999 px for pills.
- **Width:** designed at 390 px, supported up to 430 px. On a laptop the app sits inside a 390 x 844 phone frame.
- **Art aspect:** 4:5.
- **Layout:** one column. The main button sits at the bottom in the thumb zone, with the secondary button above it. The back button is always top left, and the user's own photo is always top right.

## Accessibility: WCAG 2.2 AA as the minimum

- **Contrast.** Text needs 4.5:1, and large text and UI parts need 3:1. All brand text pairs are between 11.18:1 and 17.78:1.
- **Touch targets: 44 px.** Main buttons are 50 px tall. Every round icon button has a 44 px hit area, even where the visible circle is smaller, such as the 28 px photo remove button. WCAG 2.2 AA asks for 24 px, and 44 px is the AAA level.
- **Focus.** A visible 2 px cream ring (`:focus-visible`), 17.78:1 on the background.
- **Picked art.** After user testing, a picked artwork gets a double edge: 1.5 px Deep Brown inside and 3 px Soft Aqua outside. The dark line shows on light art and the light line shows on dark art, so the edge meets the 3:1 rule for UI parts (SC 1.4.11). The single light line it replaced almost vanished on pale blue and green art.
- **Errors.** Short-answer warnings state the number of words needed, such as "Please write at least 20 words." (SC 3.3.3).
- **Forms.** Every input is linked to its label and error. Leaving unsaved edits asks "Save your changes?" with saving as the main button (SC 3.3.4).

## Motion and pause rules

- **One-shot motion stays under 5 seconds.** The splash runs 4.1 seconds and can be skipped with a tap. The mutual-match wait screen runs 3.4 seconds.
- **Anything that loops gets a pause button.** The art on Today's Palet loops, so it has one. Pausing one artwork pauses all of them.
- **Reduced motion is respected.** With the phone's reduce-motion setting on, art starts paused and wait screens are simplified. The request-sent bird becomes plain text, and the match celebration is skipped. Chat text appears at once instead of typing out.
- **Only transform and opacity are animated** in the interface, which keeps motion smooth on a phone.
- **No flashing.** Texture effects fade instead of flicker (SC 2.3.1).

## The one declared exception

The chat background is the merged artwork. Each time the chat opens, it moves for 10 seconds (two 5-second loops) and then stops on the still image. It has no pause button.

This does not meet SC 2.2.2, which asks for a pause control on motion longer than 5 seconds. I accepted it on purpose. The motion stops by itself after 10 seconds, and it sits under a 70 percent white veil, behind the messages. An 8-second version would have stopped in the middle of a loop, so I used two full loops. I list it here so the exception is easy to find.
