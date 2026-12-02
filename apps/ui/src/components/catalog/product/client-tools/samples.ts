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

    socialPost: `This cast is what kicked off the thread.

<!-- firefly-ui
\`\`\`@firefly/social-post
{"source":"farcaster","id":"0x6a1b2c3d","author":{"displayName":"Vitalik Buterin","handle":"vitalik.eth"},"text":"Rollups are the scaling path.","stats":{"replies":128,"likes":2450}}
\`\`\`
-->
`,
    socialProfile: `Stani runs Lens.

<!-- firefly-ui
\`\`\`@firefly/social-profile
{"source":"lens","handle":"stani","displayName":"Stani","bio":"Founder of Lens and Aave.","followerCount":145000,"followingCount":890}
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

    walletCard: `This wallet belongs to a well-known builder.

<!-- firefly-ui
\`\`\`@firefly/wallet-card
{"address":"0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045","ref":"wallet-1"}
\`\`\`
-->
`,

    transactionCard: `Here’s the swap.

<!-- firefly-ui
\`\`\`@firefly/transaction-card
{"chain_id":1,"hash":"0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b","ref":"tx-1"}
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

    perpsCard: `BTC funding is slightly positive, so longs are paying shorts.

<!-- firefly-ui
\`\`\`@firefly/perps-card
{"coin":"BTC","ref":"perps-1"}
\`\`\`
-->
`,

    postDraft: `Here are two takes, the second one shorter:

<!-- firefly-ui
\`\`\`@firefly/post-draft
{"text":"gm Firefly 🔥\\n\\nShipping a new way to write posts with AI today.","platform":"twitter","title":"Version 1"}
\`\`\`
-->

<!-- firefly-ui
\`\`\`@firefly/post-draft
{"text":"gm Firefly 🔥 Shipping AI-written posts today.","platform":"twitter","title":"Version 2 · shorter"}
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
