# DESIGN.md — 大胖虎星舰 点单式商城（丝绒圣诞夜）

## Brand overview
A fireworks shop (大胖虎星舰) selling to mainland Chinese families and gift buyers. The storefront behaves like a premium ordering app: pick a category on the left, tap + on the right, check out from a floating cart bar. It should feel like standing outside on New Year's Eve: dark sky, warm light, everything one tap away.

## Design thesis
Night sky, firelight: a dark ordering app where the products glow and the money shines gold.

## Colors
| Name | Value | Token | Role |
|---|---|---|---|
| Night sky | #0B1026 | scheme-1 background / --om-bg | Page surface everywhere |
| Moon white | #F2EFE8 | scheme-1 text / --om-fg | Text |
| Firelight gold | #F5B841 | scheme-1 button / --om-accent | Buttons, active states, kicker, cart icon glow |
| Gold ink | #1A1406 | scheme-1 button_label / --om-on-accent | Text and icons on gold |
| Spark gold | #FFC857 | section price_color / --om-price | Prices |
| Ember | #FF6A3D | --om-ember | Count badges only |
| Haze | fg at 6% / 9% / 10% | --om-soft / --om-raise / --om-line | Cards, rail, chips, dividers |
| Paper | #F7F4EE | product description panel | Merchant-written descriptions (authored for light pages) |

## Typography
- Text: system CJK stack — PingFang SC, Hiragino Sans GB, Noto Sans SC, Microsoft YaHei, then the theme body font.
- Numbers: DIN Alternate, Bahnschrift, Roboto Condensed; tabular numerals. Prices are the loudest type on the page.
- Store name 20/700; banner title 24/800 (40 desktop); group title 15/800 sticky; product title 15/600 list, 13/600 cards; price 19 list, 17 cards, 26 sheet; meta 12/400.

## Spacing and composition
- 4px base; gutters 12–16px mobile, 24px desktop; list rows 20px apart, cards 12px (20 desktop).
- Radius: banner 22–28, cards 18, list images 16, chips 12, dialogs 24, buttons and bars fully rounded.
- Mobile: header hidden on ordering pages; sticky 84px rail; first N categories as 2-col image cards (card_groups), rest as list rows; glass tab bar; floating glass cart bar.
- Desktop: max-width 1200px; 200px rail; cards 3–4 columns, list 2–3 columns.
- Atmosphere: one soft gold radial glow at the top; glass blur on tab bar, cart bar and sticky titles.

## Components
- Category rail with 3px gold indicator; product cards; product rows; inline stepper (minus, qty, gold plus); product sheet with swipe gallery; spec sheet; floating cart bar; cart drawer; tab bar. Header, footer, product and cart pages are Dawn's, recoloured by scheme-1.

## Dos and Don'ts
- Do let product photos carry the color; chrome stays night and gold.
- Do use gold for action and money only; ember only for counts.
- Don't add starfields, confetti or firework illustrations to the chrome.
- Don't put white panels in the ordering page (descriptions excepted).

## Motion philosophy
Quick and physical: button press-scale 180ms, sheets rise 320ms, added items arc into the cart bar 560ms and the bag pops, shimmering image placeholders. All off under prefers-reduced-motion.
