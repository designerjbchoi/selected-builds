# Design system

Palet has one dark theme. The artworks are pastel, and on a warm near-black background they glow like pictures in a dark room, with no frames needed. Each artwork fills a 4:5 card, the shape of a portrait photo, because in Palet it takes the place of one.

I designed the system in Figma first: information architecture, then grayscale wireframes, then type and layout, then color. The final values live in code.

## Brand principles

Five principles guided every screen. Each one shows up as a concrete rule:

- **Words before faces:** photos and the full profile open only after both people pick each other.
- **One person at a time:** Today's Palet shows one person per screen, up to six a day.
- **Dark text on color:** text on any color fill is dark, never cream.
- **Calm, not addictive:** six people a day gives the day an end. Motion is short, and anything that loops can be paused.
- **Accessible by default:** WCAG 2.2 AA is the minimum, not a final check.

## tokens.css

Every brand color, font, size, space and radius is defined as a CSS variable in [`tokens.css`](../tokens.css). Its first rule reads: "Do not type values directly. Only use the variables in this file." Each color comes with its measured contrast ratios, so a reviewer can check a pair without a tool.

- **Colors, fonts and weights:** `styles.css` takes them from the variables. Raw color values remain mostly for see-through overlays (rgb with alpha), the laptop phone frame and the light end screen.
- **Sizes and spacing:** these are still typed in px in `styles.css`, so the type and layout values below are the ones the screens use. Moving them onto the token scale is the next cleanup.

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
| The user's messages | Soft Blue with black text | 14.8:1 |
| Text on the veiled art | Deep Brown | 8.8:1 or more, even over the darkest art |

Color rules:

- **Dark text on fills:** text on a color fill is always dark, usually Deep Brown. Cream on the Soft Blue (lavender) button would drop to 1.34:1.
- **No stacking:** primary, secondary and accent are never placed on each other. Their contrast with each other is only 1.07 to 1.19.
- **Never color alone:** a picked chip changes from a dark fill to a light fill, a brightness difference of 10.60:1, and screen readers hear it as pressed. An error always has an icon and a sentence.
- **Links:** always underlined.
- **Three marks in a row:** where three marks sit side by side, such as the start steps or waiting dots, they go coral, aqua, blue in that order, so no screen leans on cream alone.

## Type

Three fonts, three voices:

- **DM Serif Display** for the logo and titles. It gives titles the feel of notebook headings, and it is never used below 22 px.
- **The phone's system font** (SF Pro on Apple devices) for everything people read and tap. It is not loaded as a web font.
- **The phone's serif** (New York on iPhone) only for Palet's own chat messages, so the app's voice never looks like a person's message.

| Role | Size / line height (px) | Font |
| :--- | :--- | :--- |
| Logo "Palet" | 104 on the splash, 64 on the welcome screen | DM Serif Display Italic, -0.025em |
| Wait-screen titles | 24 to 30 | DM Serif Display |
| Screen titles | 28 / 34 | DM Serif Display, +0.01em |
| Sheet titles | 24 / 30 | DM Serif Display |
| Journal question | 22 / 29 | DM Serif Display, +0.02em for easier reading |
| Journal answer | 17 / 26 | System font |
| Buttons, inputs, chat messages | 16 | System font, buttons in semibold |
| Secondary text, chips | 15 | System font |
| Hints, captions, field errors | 13 / 18 | System font |

Text fields are 16 px or larger, because iOS zooms into any input below 16 px.

## Layout and shape

- **Width:** designed at 390 px, supported up to 430 px. On a laptop the app sits inside a 390 px wide phone frame.
- **Side margin:** 20 px on every screen.
- **Radius:** 999 px pills for buttons and chips. Cards and art use 16 to 20 px corners, and bottom sheets 22 px.
- **Art:** 4:5 on cards and profiles.
- **One column:** the main button sits at the bottom in the thumb zone, with the secondary button above it. The back button is always top left. On the main screens, the user's own photo sits top right and opens Me.

## Accessibility: WCAG 2.2 AA as the minimum

- **Contrast:** text needs 4.5:1, and large text and UI parts need 3:1. All brand text pairs are between 11.18:1 and 17.78:1.
- **Touch targets:** main buttons are 50 px tall. Chips, checkboxes and every round icon button have a 44 px hit area, even where the visible circle is smaller, such as the 28 px photo remove button. WCAG 2.2 AA asks for 24 px, and 44 px is the AAA level.
- **Focus:** a visible 2 px cream ring (`:focus-visible`), 17.78:1 on the background.
- **Picked art:** after user testing, a picked artwork gets a double edge: 1.5 px Deep Brown inside and 3 px Soft Aqua outside. The dark line shows on light art and the light line shows on dark art, so the edge meets the 3:1 rule for UI parts (SC 1.4.11). The single light line it replaced almost vanished on pale blue and green art.
- **Errors:** short-answer warnings state the number of words needed, such as "Please write at least 20 words." (SC 3.3.3).
- **Forms:** every input is linked to its label and error. Leaving unsaved edits asks "Save your changes?" with saving as the main button (SC 3.3.4).
- **Privacy:** other people's profiles and journals cannot be selected or copied, their photos cannot be saved with a long press, and they are hidden when printed. When the app goes to the background, they blur, so the app switcher picture never shows them.

## Motion and pause rules

- **One-shot motion stays under 5 seconds.** The splash runs 4.1 seconds and can be skipped with a tap. The wait screen before "The feeling is mutual" runs 3.4 seconds.
- **Anything that loops gets a pause button.** One tap pauses every moving artwork on the screen.
- **Reduced motion is respected.** With the phone's reduce-motion setting on, art starts paused and wait screens show their final state. The request-sent bird is removed, leaving plain text, and the match celebration effects are skipped. Chat text appears at once instead of typing out.
- **Light on the phone:** interface animations mostly use transform and opacity, which a phone can run smoothly.
- **No flashing:** texture effects fade or shimmer gently, never flash (SC 2.3.1).

## The one declared exception

The chat background is the merged artwork. Each time the chat opens, it moves for 10 seconds (two 5-second loops) and then stops on the still image. It has no pause button.

This does not meet SC 2.2.2, which asks for a pause control on motion longer than 5 seconds. I accepted it on purpose. The motion stops by itself, and it sits under a 70 percent white veil, behind the messages. A shorter run would have stopped in the middle of a loop, so I used two full loops. I list it here so the exception is easy to find.
