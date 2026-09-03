/** Markdown sources that mount client-tool cards from firefly-ui comments. */

export const CLIENT_TOOL_SAMPLES = {
    predictionEvent: `Polymarket's 2028 field has a clear front-runner.

<!-- firefly-ui
\`\`\`@firefly/prediction-event
{"platform":"polymarket","id":"presidential-election-winner-2028","ref":"prediction-1"}
\`\`\`
-->
`,

    predictionTrader: `This account is one of Polymarket's biggest all-time winners.

<!-- firefly-ui
\`\`\`@firefly/prediction-trader
{"platform":"polymarket","address":"0x204f72f35326db932158cba6adff0b9a1da95e14","ref":"trader-1"}
\`\`\`
-->
`,

    articleCard: `Here’s the piece it’s based on.

<!-- firefly-ui
\`\`\`@firefly/article-card
{"id":"PRAG1TKu4T5lvTKTUJrdFkqnciA-OGGsnG01fOd_KEU","ref":"article-1"}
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
