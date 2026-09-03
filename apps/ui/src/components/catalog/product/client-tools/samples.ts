/** Markdown sources that mount client-tool cards from firefly-ui comments. */

export const CLIENT_TOOL_SAMPLES = {
    predictionEvent: `The market puts it around 60% right now.

<!-- firefly-ui
\`\`\`@firefly/prediction-event
{"platform":"polymarket","id":"will-it-rain-in-nyc-today","ref":"prediction-1"}
\`\`\`
-->
`,

    predictionTrader: `This wallet is up about $48k on Polymarket this year.

<!-- firefly-ui
\`\`\`@firefly/prediction-trader
{"platform":"polymarket","address":"0x1234abcd1234abcd1234abcd1234abcd1234abcd","ref":"trader-1"}
\`\`\`
-->
`,

    articleCard: `Here’s the piece it’s based on.

<!-- firefly-ui
\`\`\`@firefly/article-card
{"id":"endgame-eth-scaling","ref":"article-1"}
\`\`\`
-->
`,

    overview: `ETH is about $3,421, up 4.2% over 7 days.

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

    tokenCard: `ETH is trading around $3,421, up about 2% on the day.

<!-- firefly-ui
\`\`\`@firefly/token-card
{"coingecko_id":"ethereum","ref":"quote-1"}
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
} as const;
