# The Figma icon library

- File: Firefly Foundations, `fileKey` `PcnGMxFePSMsTvlKvWOus1`. URL: https://www.figma.com/design/PcnGMxFePSMsTvlKvWOus1/Firefly-Foundations?node-id=1179-1263
- Iconography page: node `1179:1263`. Icon library section: node `1361:350`. The guideline text frame is `1361:464`.
- Each icon is a frame `icon/<name>` (spaces and capitals appear in some frame names, e.g. `icon/order book`, `icon/Follow`) holding ten symbols named `style=outline|filled, size=14|16|20|24|28`. Only the `size=24` symbols are copied; the other sizes are the same artwork scaled.
- Other frames on the page (`icon guide`, `token`, `Wallet action/*`, chain marks, sports icons) are working boards and brand marks, not the library.

## Reading the library

Use the Figma MCP tools your harness provides.

- Overview of frames: the `get_metadata` tool on node `1361:350` (large; read it with a JSON query rather than whole).
- One glyph's SVG: the `download_assets` tool with `defaultFormat: "svg"` on the `style=outline, size=24` symbol id, or a read-only plugin script through the `use_figma` tool that calls `exportAsync({ format: 'SVG_STRING', svgIdAttribute: false })` on each 24px symbol. The plugin route can export many frames at once; keep each call's return under ~20 KB (about 16 icon frames).
- When copying, keep the inner elements only, replace `#08090A` / `black` with `currentColor`, drop `clip-path` wrappers and `<defs>`, keep `fill-rule`/`clip-rule`.

## Known issues in the Figma file (as of 2026-10-16)

Tell the user when one of these matters; design should fix them in Figma.

- `icon/repost` is a copy of `icon/like`; code uses a code-drawn `repost`.
- `icon/swap` filled is the unexpanded outline stroke; code uses the outline for both.
- `icon/unread` outline is drawn with fills, not a stroke.
- `icon/refresh` uses `black` and a clip path; code strips both.
- `icon/bookmark` meets its V cut at 49°, so the mitre joins spike past the live area; code uses a code-drawn `bookmark` whose sides end on a square foot.

## Name mapping

Code names differ from some Figma frame names (the frame name is kept in `scripts/figma.json` → `figma`):

| Figma frame                                    | Code name                                    |
| ---------------------------------------------- | -------------------------------------------- |
| `arrow-left/right/up/down`                     | `chevron-left/right/up/down`                 |
| `arrow-slide-right`                            | `arrow-right`                                |
| `Expanded` / `Collapsed`                       | `chevron-double-down` / `chevron-double-up`  |
| `add border` / `subtract border` / `done border` | `add-circle` / `subtract-circle` / `check-circle` |
| `done` / `closed`                              | `check` / `close`                            |
| `send` / `withdraw` / `add funds`              | `arrow-up-right` / `arrow-up-circle` / `arrow-down-circle` |
| `withdraw cash` / `add funds cash`             | `cash-out` / `cash-in`                       |
| `profile` / `Follow`                           | `user` / `user-add`                          |
| `message` / `new chat`                         | `mail` / `chat-add`                          |
| `like` / `favorite`                            | `heart` / `star`                             |
| `hide` / `Unhide` / `Mute` / `UnMute`          | `eye-off` / `eye` / `volume-off` / `volume`  |
| `scan` / `network` / `ethersacn link`          | `qrcode` / `globe` / `external-link`         |
| `tips` / `limited` / `draw` / `k-line`         | `alert-circle` / `lightning` / `equal` / `candlestick` |
| `photo` / `watch` / `setting` / `dollars`      | `image` / `video` / `settings` / `dollar`    |
| `unread` / `firefly AI` / `order book`         | `notification-unread` / `firefly-ai` / `order-book` |
| `Transfer` / `Transfer two` / `Gacha` / `Buyback` | `transfer` / `transfer-vertical` / `gacha` / `buyback` |

New Figma glyphs: use the frame name in kebab case unless it describes a context rather than the shape; then follow the naming rules in [guidelines.md](guidelines.md#naming).
