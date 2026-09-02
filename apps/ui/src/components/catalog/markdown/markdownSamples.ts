/** Source samples for the Agent Markdown catalog. Each string is valid GFM. */

export const MARKDOWN_SAMPLES = {
    overview: `## ETH is holding $3,240

Ethereum printed a higher low on the 4h and is sitting on the **$3,240** support. I would not chase here — wait for a close back above *$3,280* or fade a sweep of ~~$3,300~~ if volume dries up.

1. Confirm the 4h close
2. Size from the $3,180 invalidation
3. Trail once $3,400 is accepted

> Funding is mildly long. A squeeze is more likely than a clean breakout.

See the [Mask Network write-up](https://mask.io/about) and the citation chip [1](https://journalism.berkeley.edu/mask-network-academy-funds-new-class/). Autolink: https://firefly.social

\`\`\`ts
const invalidation = 3180;
const target = 3400;
\`\`\`

| Level | Price | Note |
| --- | ---: | --- |
| Support | $3,240 | 4h higher low |
| Invalidation | $3,180 | Sweep then fail |
| Target | $3,400 | Prior range high |

- [x] Pull the 4h chart
- [ ] Wait for the close
- [ ] Place the order
`,

    headings: `# Heading 1

Models usually lead with \`##\`. H1 is styled the same size as H2.

## Heading 2

### Heading 3

#### Heading 4

##### Heading 5

###### Heading 6

#### Heading with \`inline code\`

#### Tight list under an H4

- First item
- Second item
`,

    emphasis: `Regular paragraph with **bold**, *italic*, ***both***, and ~~struck~~ text.

Underscores also work: __bold__ and _italic_.

CJK strong closes after punctuation without a space: **注意：**内容 still continues, **Notice:**后续, **提醒！**继续.

Hard line break (two trailing spaces):  
second visual line in the same paragraph.

Escaped markers stay literal: \\*not italic\\* and \\[not a link].
`,

    lists: `Unordered:

- Spot
- Perps
  - ETH-USD
  - BTC-USD
- Options

Ordered:

1. Check the mark
2. Size the position
3. Set invalidation

Nested ordered list inside bullets (markers sit inside):

- Markets
  1. ETH
  2. BTC
- Then a paragraph item

  Continues on the next line as a nested paragraph.
`,

    taskLists: `Progress on this reply:

- [x] Fetch the quote
- [x] Compare venues
- [ ] Draft the swap
- [ ] Ask which wallet to use
`,

    blockquotes: `> Funding is mildly long. A squeeze is more likely than a clean breakout.

> Nested quote:
>
> > The inner line stays indented.
>
> Back to the outer quote with **bold** and \`code\`.
`,

    inlineCode: `Inline code for a symbol: \`ETH-USD\`.

An inline-code HTTP(S) URL becomes a live link: \`https://firefly.social\`

Mixed tokens stay code: \`curl https://firefly.social\`
`,

    fencedCode: `Typed fence with highlighting once the reply settles:

\`\`\`ts
function invalidation(entry: number, risk: number) {
  return entry - risk;
}
\`\`\`

\`\`\`css
.overlay[hidden] {
  display: none;
}
\`\`\`

Unlabeled fence:

\`\`\`
plain output
no language id
\`\`\`
`,

    tables: `| Level | Price | Note |
| --- | ---: | --- |
| Support | $3,240 | 4h higher low |
| Invalidation | $3,180 | Sweep then fail |
| Target | $3,400 | Prior range high with \`limit\` |

Wide table that scrolls horizontally:

| Venue | Pair | Bid | Ask | Spread | 24h volume | Funding |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Binance | ETHUSDT | 3240.12 | 3240.18 | 0.06 | 1.2B | 0.01% |
| Bybit | ETHUSDT | 3240.05 | 3240.22 | 0.17 | 890M | 0.012% |
| OKX | ETH-USDT | 3239.90 | 3240.30 | 0.40 | 640M | 0.009% |
`,

    links: `Descriptive phrase stays a text link: [Mask Network](https://mask.io/about "Official page").

Bare URL and host labels render as hostname chips: [https://journalism.berkeley.edu/mask-network-academy-funds-new-class/](https://journalism.berkeley.edu/mask-network-academy-funds-new-class/) and [journalism.berkeley.edu](https://journalism.berkeley.edu/mask-network-academy-funds-new-class/).

Numeric citations also chip: [1](https://journalism.berkeley.edu/mask-network-academy-funds-new-class/) [2](https://iq.wiki/suji)

GFM autolink: https://firefly.social

Mailto stays a plain anchor: [dev@example.com](mailto:dev@example.com)

data: and relative destinations are stripped: [unsafe](data:text/html,hi) and [local](/local/path)
`,

    images: `Remote HTTP(S) images load:

![DimensionDev](https://avatars.githubusercontent.com/u/32947014?s=160&v=4)

Local and non-http sources render the alt text instead:

![Blocked local image](/local-icon.png)
`,

    footnotes: `ETH printed a higher low on the 4h.[^4h]

I would wait for a close back above $3,280.[^close]

今日紫外线强度为 **中等**。^[来源：中国天气网「紫外线指数-温州」页，今日与未来几天均为中等]

[^4h]: Four-hour candle, UTC.
[^close]: A close, not a wick, through the level.
`,

    searchCitations: `温州空气质量页面显示为“优”；紫外线预报显示今日最高约为 **5**，属于中等强度。\uE200cite\uE202turn0search0\uE202turn0search1\uE201`,

    horizontalRule: `Above the rule.

---

Below the rule.
`,

    clientTools: `ETH is about $3,421, up 4.2% over 7 days.

<!-- firefly-ui
\`\`\`@firefly/price-chart
{"ticker":"ETH","id":"ethereum","range":"7d","ref":"quote-1"}
\`\`\`
-->

The landing page is ready.

<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/index.html","kind":"html","ref":"sandbox-1"}
\`\`\`
-->
`,

    sandboxPreview: `The landing page is ready.

<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/index.html","kind":"html"}
\`\`\`
-->
`,

    sandboxPreviewFormats: `A few files from the sandbox:

<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/report.pdf","kind":"pdf","title":"report.pdf"}
\`\`\`
-->

<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/README.md","kind":"markdown","title":"README.md"}
\`\`\`
-->

<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/photo.png","kind":"external","title":"photo.png"}
\`\`\`
-->
`,

    streaming: `## Live quote

ETH is holding **$3,240**. I would wait for a close back above *$3,280*.

\`\`\`ts
const support = 3240;
const trigger = 3280;
\`\`\`

- Confirm the 4h close
- Size from $3,180
`,
} as const;
