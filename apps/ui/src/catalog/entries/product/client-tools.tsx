import type { CatalogCategory } from '#/catalog/types.js';
import { MarkdownDemo } from '#/components/catalog/foundation/markdown/MarkdownDemo.js';
import {
    ArticleCardErrorDemo,
    ArticleCardNoCoverDemo,
    ArticleCardPendingDemo,
    ArticleCardWithCoverDemo,
} from '#/components/catalog/product/client-tools/ArticleClientCardDemo.js';
import {
    ArtifactFileCardBusyDemo,
    ArtifactFileCardDemo,
    ArtifactFileCardKindsDemo,
} from '#/components/catalog/product/client-tools/ArtifactFileCardDemo.js';
import {
    MarketChartCardCountDemo,
    MarketChartCardDemo,
    MarketChartCardFallbackDemo,
    MarketChartCardFlowsDemo,
    MarketChartCardLevelDemo,
    MarketChartCardPanelsDemo,
    MarketChartCardShareDemo,
    MarketChartCardStaleDemo,
    MarketChartCardZonesDemo,
} from '#/components/catalog/product/client-tools/MarketChartCardDemo.js';
import {
    PerpsCardBuilderDexDemo,
    PerpsCardDemo,
    PerpsCardErrorDemo,
    PerpsCardPendingDemo,
    PerpsCardStaticDemo,
    PerpsCardTradeDemo,
} from '#/components/catalog/product/client-tools/PerpsCardDemo.js';
import {
    PostDraftCardComposerDemo,
    PostDraftCardDemo,
    PostDraftCardOverLimitDemo,
} from '#/components/catalog/product/client-tools/PostDraftCardDemo.js';
import {
    PredictionEventBinaryDemo,
    PredictionEventErrorDemo,
    PredictionEventFieldDemo,
    PredictionEventOpinionDemo,
    PredictionEventPendingDemo,
} from '#/components/catalog/product/client-tools/PredictionEventCardDemo.js';
import {
    PredictionTraderDownDemo,
    PredictionTraderErrorDemo,
    PredictionTraderOpinionDemo,
    PredictionTraderPendingDemo,
    PredictionTraderPolymarketDemo,
} from '#/components/catalog/product/client-tools/PredictionTraderCardDemo.js';
import {
    PriceChartCardDemo,
    PriceChartCardDownDemo,
    PriceChartCardEmptyDemo,
    PriceChartCardErrorDemo,
    PriceChartCardPendingDemo,
    SimplePriceChartDemo,
} from '#/components/catalog/product/client-tools/PriceChartCardDemo.js';
import { CLIENT_TOOL_SAMPLES } from '#/components/catalog/product/client-tools/samples.js';
import {
    ChannelClientCardDemo,
    SocialPostCardDemo,
    SocialPostCardTextOnlyDemo,
    SocialProfileCardDemo,
    UserMessageWithCardDemo,
} from '#/components/catalog/product/client-tools/SocialEntityCardDemo.js';
import {
    TokenCardDemo,
    TokenCardDexDemo,
    TokenCardErrorDemo,
    TokenCardPendingDemo,
    TokenCardStaticDemo,
} from '#/components/catalog/product/client-tools/TokenCardDemo.js';
import {
    TransactionErrorDemo,
    TransactionFailedDemo,
    TransactionPendingDemo,
    TransactionSwapDemo,
} from '#/components/catalog/product/client-tools/TransactionCardDemo.js';
import {
    WalletCardBareDemo,
    WalletCardErrorDemo,
    WalletCardLinkedDemo,
    WalletCardPendingDemo,
} from '#/components/catalog/product/client-tools/WalletCardDemo.js';

export const clientToolsCategory: CatalogCategory = {
    slug: 'client-tools',
    section: 'product',
    label: 'Client Tools',
    description:
        'Cards in agent replies: entity cards the agent embeds with a firefly-ui comment, validated against @dimensiondev/ai-client-tools, and cards the chat draws from a server tool result on its own.',
    entries: [
        {
            slug: 'client-tools',
            title: 'Overview',
            description:
                'HTML comments the agent emits after a matching server tool. The client pulls the inner @firefly/ fence, validates the JSON against @dimensiondev/ai-client-tools, and mounts a card in place of the comment. @firefly/price-chart loads Firefly market-chart data from ticker + CoinGecko id + range, and the CoinGecko logo from /v2/token/single_token. @firefly/token-card loads a compact token stat card from coingecko_id (CEX) or chain_id + address (DEX). @firefly/sandbox-preview mounts SandboxPreviewCard from an allowlisted https URL. Unknown names, extra keys, and invalid JSON render nothing.',
            examples: [
                {
                    description:
                        'price-chart fetches a live ETH figure from the payload id. sandbox-preview mounts the compact preview card.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.overview} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/price-chart
{"ticker":"ETH","id":"ethereum","range":"7d"}
\`\`\`
-->`,
                },
            ],
        },
        {
            slug: 'sandbox-preview',
            title: 'Sandbox Preview',
            description:
                'Live @dimensiondev/ui/SandboxPreviewCard mounted from an @firefly/sandbox-preview comment. The payload copies url + kind from sandbox_preview. Non-*.vercel.run hosts render nothing. Chat wires open / download / liveness; this catalog page uses the default new-tab click.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment after the sentence it supports.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.sandboxPreview} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/sandbox-preview
{"url":"https://example.vercel.run/index.html","kind":"html"}
\`\`\`
-->`,
                },
                {
                    label: 'formats',
                    description: 'PDF, Markdown, and external files pick an icon and subtitle from kind + title.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.sandboxPreviewFormats} />,
                    usage: `{"url":"https://example.vercel.run/report.pdf","kind":"pdf","title":"report.pdf"}`,
                },
            ],
        },
        {
            slug: 'saved-file',
            title: 'Saved File',
            description:
                "Live @dimensiondev/ui/ArtifactFileCard — one card per file the agent saved with save_artifact, drawn from that call's result ({ artifactId, version, title, kind, filename, mediaType, sizeBytes }). The agent writes nothing: apps/chat collectSavedArtifacts reads every finished call in the turn, a later save of the same file replacing the earlier card, and AssistantMessage places the cards after the first text. The overlay opens the version that call saved; the right button downloads it. apps/chat SavedArtifactCard supplies the kind icon, the meta line and the open / download actions.",
            examples: [
                {
                    label: 'default',
                    description: 'Click the card to open the file. The download button sits on the right.',
                    render: <ArtifactFileCardDemo />,
                    usage: `import { ArtifactFileCard } from '@dimensiondev/ui/ArtifactFileCard';

collectSavedArtifacts(message.parts).map((artifact) => <SavedArtifactCard key={artifact.artifactId} artifact={artifact} />);

// SavedArtifactCard renders:
<ArtifactFileCard
    title={artifact.title}
    meta="PDF · 248 KB"
    icon={<ArtifactKindIcon kind={artifact.kind} className="size-5" />}
    busy={busy}
    onOpen={open}
    onDownload={download}
/>`,
                },
                {
                    label: 'kinds',
                    description:
                        'The icon and the first meta word follow the artifact kind. A later version adds Version N.',
                    render: <ArtifactFileCardKindsDemo />,
                    usage: `<ArtifactFileCard title="Stablecoin supply" meta="Spreadsheet · 31 KB · Version 3" icon={<TableIcon className="size-5" />} onOpen={open} onDownload={download} />`,
                },
                {
                    label: 'busy',
                    description:
                        'Opening swaps the icon for a spinner; downloading spins the button. Both actions wait while one runs.',
                    render: <ArtifactFileCardBusyDemo />,
                    usage: `<ArtifactFileCard busy="open" {...props} />
<ArtifactFileCard busy="download" {...props} />`,
                },
            ],
        },
        {
            slug: 'token-card',
            title: 'Token Card',
            description:
                'Live @dimensiondev/ui/TokenCard — a compact token stat card (logo, name, ticker, price, 24h change, market cap, 24h volume) that links to the Firefly token detail page. The payload carries identity only: coingecko_id for a listed coin (CEX), or chain_id + address for an on-chain token (DEX). The card fetches /v2/token/single_token or /v1/dex/coin/detail itself. No chart — use @firefly/price-chart when the user wants the series.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live ETH from Firefly, CEX path.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.tokenCard} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/token-card
{"coingecko_id":"ethereum"}
\`\`\`
-->`,
                },
                {
                    label: 'cex',
                    description: 'Live coin by CoinGecko id — same id as /token/cex/:id and @firefly/price-chart.',
                    render: <TokenCardDemo />,
                    usage: `import { TokenCard } from '@dimensiondev/ui/TokenCard';

<TokenCard target={{ kind: 'cex', coingeckoId: 'ethereum' }} />`,
                },
                {
                    label: 'dex',
                    description: 'On-chain token by chain id + contract address (WETH on Base).',
                    render: <TokenCardDexDemo />,
                    usage: `<TokenCard target={{ kind: 'dex', chainId: 8453, address: '0x4200000000000000000000000000000000000006' }} />`,
                },
                {
                    label: 'static',
                    description: 'Pass data to skip the fetch (offline demo / server render).',
                    render: <TokenCardStaticDemo />,
                    usage: `<TokenCard target={{ kind: 'cex', coingeckoId: 'ethereum' }} data={tokenCardData} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <TokenCardPendingDemo />,
                    usage: `<TokenCard target={{ kind: 'cex', coingeckoId: 'ethereum' }} data={tokenCardData} pending />`,
                },
                {
                    label: 'error',
                    description:
                        'Unsupported id — the request resolves empty and the card shows an error with a retry.',
                    render: <TokenCardErrorDemo />,
                    usage: `<TokenCard target={{ kind: 'cex', coingeckoId: 'unsupported-token-demo' }} />`,
                },
            ],
        },
        {
            slug: 'perps-card',
            title: 'Perps Card',
            description:
                'Live @dimensiondev/ui/PerpsCard — a compact Hyperliquid perpetuals market card (coin icon, market, max leverage, mark price, 24h change, hourly funding, open interest, 24h volume) that links to the Firefly perpetuals page. The payload carries identity only: coin, the raw Hyperliquid market name (BTC, xyz:TSLA). The card fetches Hyperliquid metaAndAssetCtxs itself.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live BTC from Hyperliquid.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.perpsCard} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/perps-card
{"coin":"BTC"}
\`\`\`
-->`,
                },
                {
                    label: 'main dex',
                    description: 'Live market by its raw Hyperliquid name — same value as /perpetuals/:coin.',
                    render: <PerpsCardDemo />,
                    usage: `import { PerpsCard } from '@dimensiondev/ui/PerpsCard';

<PerpsCard target={{ coin: 'BTC' }} />`,
                },
                {
                    label: 'builder dex',
                    description: 'A builder-deployed market keeps its dex prefix; the card shows it next to the name.',
                    render: <PerpsCardBuilderDexDemo />,
                    usage: `<PerpsCard target={{ coin: 'xyz:TSLA' }} />`,
                },
                {
                    label: 'static',
                    description: 'Pass data to skip the fetch (offline demo / server render).',
                    render: <PerpsCardStaticDemo />,
                    usage: `<PerpsCard target={{ coin: 'BTC' }} data={perpsCardData} />`,
                },
                {
                    label: 'trade buttons',
                    description:
                        'With onTrade the card adds Long / Short buttons; the host opens its order form for the market and side.',
                    render: <PerpsCardTradeDemo />,
                    usage: `<PerpsCard target={{ coin: 'BTC' }} onTrade={(coin, direction) => openOrder(coin, direction)} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <PerpsCardPendingDemo />,
                    usage: `<PerpsCard target={{ coin: 'BTC' }} data={perpsCardData} pending />`,
                },
                {
                    label: 'error',
                    description: 'Unlisted coin — the market is missing and the card shows an error with a retry.',
                    render: <PerpsCardErrorDemo />,
                    usage: `<PerpsCard target={{ coin: 'NOTAMARKET' }} />`,
                },
            ],
        },
        {
            slug: 'post-draft',
            title: 'Post Draft',
            description:
                'Live @dimensiondev/ui/PostDraftCard — @firefly/post-draft. An unsent post the agent wrote: a ClientCardHeader with the version title (or Draft) over the network, a Draft badge when a title is shown, the text with its line breaks, and a character count that turns red past the network limit. Copy copies only the text. In the Firefly app the host adds "Edit & publish", which opens the composer with the text filled in; the card itself never publishes. One card per version; the payload carries the text, so there is nothing to fetch. It never rides in a user message.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment, two versions. Copy only, as in a standalone chat.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.postDraft} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/post-draft
{"text":"gm Firefly 🔥 Shipping AI-written posts today.","platform":"twitter","title":"Version 2 · shorter"}
\`\`\`
-->`,
                },
                {
                    label: 'copy only',
                    description: 'No host composer (standalone chat, compact card): only Copy.',
                    render: <PostDraftCardDemo />,
                    usage: `import { PostDraftCard } from '@dimensiondev/ui/PostDraftCard';

<PostDraftCard data={{ text, platform: 'twitter', title: 'Version 1' }} />`,
                },
                {
                    label: 'edit & publish',
                    description:
                        'With onOpenComposer the card adds Edit & publish; the host opens its composer with the text.',
                    render: <PostDraftCardComposerDemo />,
                    usage: `<PostDraftCard data={data} onOpenComposer={(text) => requestHostOpenComposer(text)} />`,
                },
                {
                    label: 'over the limit',
                    description: 'A draft longer than the network allows: the count turns red and says which limit.',
                    render: <PostDraftCardOverLimitDemo />,
                    usage: `<PostDraftCard data={{ text: longText, platform: 'twitter' }} onOpenComposer={openComposer} />`,
                },
            ],
        },
        {
            slug: 'prediction-event',
            title: 'Prediction Event',
            description:
                'Live @dimensiondev/ui/PredictionEventCard — a compact prediction-market card (title, image, end date, volume, top outcomes with odds) that links to the Firefly event page. The payload carries identity only: platform (polymarket | opinion) + id (Polymarket event slug or Opinion topic id), and multi when the event groups several sub-markets. The card fetches /v1/polymarket/event/detail or /v1/opinion/market/detail itself and shows a Yes/No split or up to four ranked candidates.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live Polymarket event by slug.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.predictionEvent} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/prediction-event
{"platform":"polymarket","id":"presidential-election-winner-2028"}
\`\`\`
-->`,
                },
                {
                    label: 'binary',
                    description: 'A single Yes/No question — both outcomes with their implied probability.',
                    render: <PredictionEventBinaryDemo />,
                    usage: `import { PredictionEventCard } from '@dimensiondev/ui/PredictionEventCard';

<PredictionEventCard target={{ platform: 'polymarket', id: 'will-it-rain-in-nyc-today', multi: false }} />`,
                },
                {
                    label: 'candidate field',
                    description:
                        'A grouped event — up to four sub-markets ranked by their Yes price. Links to ?type=multi.',
                    render: <PredictionEventFieldDemo />,
                    usage: `<PredictionEventCard target={{ platform: 'polymarket', id: 'presidential-election-winner-2028', multi: true }} />`,
                },
                {
                    label: 'opinion',
                    description: 'Firefly Opinion market — same card, opinion platform badge and deep link.',
                    render: <PredictionEventOpinionDemo />,
                    usage: `<PredictionEventCard target={{ platform: 'opinion', id: '9931', multi: false }} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <PredictionEventPendingDemo />,
                    usage: `<PredictionEventCard target={{ platform: 'polymarket', id: 'x', multi: false }} data={data} pending />`,
                },
                {
                    label: 'error',
                    description: 'Unknown slug — the request resolves empty and the card shows an error with a retry.',
                    render: <PredictionEventErrorDemo />,
                    usage: `<PredictionEventCard target={{ platform: 'polymarket', id: 'unsupported-demo-slug', multi: false }} />`,
                },
            ],
        },
        {
            slug: 'prediction-trader',
            title: 'Prediction Trader',
            description:
                'Live @dimensiondev/ui/PredictionTraderCard — a compact trader card (avatar, name, wallet, all-time PnL, and win rate on Polymarket or lifetime volume on Opinion) that links to the Firefly trader profile. The payload carries identity only: platform (polymarket | opinion) + address (0x wallet). The card fetches /v1/polymarket/profile/info or /v1/bets/portfolio itself. PnL is green above zero, red below.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live Polymarket trader by wallet.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.predictionTrader} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/prediction-trader
{"platform":"polymarket","address":"0x204f72f35326db932158cba6adff0b9a1da95e14"}
\`\`\`
-->`,
                },
                {
                    label: 'polymarket',
                    description: 'PnL, return, win rate and positions traded — a trader in profit.',
                    render: <PredictionTraderPolymarketDemo />,
                    usage: `import { PredictionTraderCard } from '@dimensiondev/ui/PredictionTraderCard';

<PredictionTraderCard target={{ platform: 'polymarket', address: '0x…' }} />`,
                },
                {
                    label: 'in the red',
                    description: 'Same card, negative PnL and return render in red.',
                    render: <PredictionTraderDownDemo />,
                    usage: `<PredictionTraderCard target={{ platform: 'polymarket', address: '0x…' }} />`,
                },
                {
                    label: 'opinion',
                    description: 'Firefly Opinion trader — PnL and lifetime volume, opinion badge and deep link.',
                    render: <PredictionTraderOpinionDemo />,
                    usage: `<PredictionTraderCard target={{ platform: 'opinion', address: '0x…' }} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <PredictionTraderPendingDemo />,
                    usage: `<PredictionTraderCard target={{ platform: 'polymarket', address: '0x…' }} data={data} pending />`,
                },
                {
                    label: 'error',
                    description: 'Zero address — the request resolves empty and the card shows an error with a retry.',
                    render: <PredictionTraderErrorDemo />,
                    usage: `<PredictionTraderCard target={{ platform: 'polymarket', address: '0x0000…0000' }} />`,
                },
            ],
        },
        {
            slug: 'article-card',
            title: 'Article Card',
            description:
                'Live @dimensiondev/ui/ArticleClientCard — a compact article card (cover, clamped title, short excerpt, author + source + date) that links to the Firefly article page. The payload carries identity only: id (the Firefly article id, same value as /article/:id). The card fetches /v1/article/contents_by_ids itself and derives a plain-text excerpt from the HTML / markdown body.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live Mirror article by Firefly id.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.articleCard} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/article-card
{"id":"PRAG1TKu4T5lvTKTUJrdFkqnciA-OGGsnG01fOd_KEU"}
\`\`\`
-->`,
                },
                {
                    label: 'with cover',
                    description:
                        'Cover image, two-line title, author · platform · date. Excerpt hidden behind the cover on narrow cards.',
                    render: <ArticleCardWithCoverDemo />,
                    usage: `import { ArticleClientCard } from '@dimensiondev/ui/ArticleClientCard';

<ArticleClientCard target={{ id: '<article id>' }} />`,
                },
                {
                    label: 'no cover',
                    description: 'No cover image — the excerpt carries the preview.',
                    render: <ArticleCardNoCoverDemo />,
                    usage: `<ArticleClientCard target={{ id: '<article id>' }} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <ArticleCardPendingDemo />,
                    usage: `<ArticleClientCard target={{ id: 'x' }} data={data} pending />`,
                },
                {
                    label: 'error',
                    description: 'Unknown id — the request resolves empty and the card shows an error with a retry.',
                    render: <ArticleCardErrorDemo />,
                    usage: `<ArticleClientCard target={{ id: 'unsupported-demo-article' }} />`,
                },
            ],
        },
        {
            slug: 'social-post',
            title: 'Social Post',
            description:
                'Live @dimensiondev/ui/SocialPostCard — @firefly/social-post. X / Farcaster / Lens / Bluesky need a signed-in SDK, so the payload carries the rendered fields and the card is pure presentation; the link is derived from source + id. The same card rides in a user message when someone asks the agent about a post from Firefly.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment in an assistant reply.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.socialPost} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/social-post
{"source":"farcaster","id":"0x…","author":{"displayName":"…","handle":"…"},"text":"…"}
\`\`\`
-->`,
                },
                {
                    label: 'post',
                    description:
                        'Author, handle and source icon, three-line excerpt, first image, date and engagement.',
                    render: <SocialPostCardDemo />,
                    usage: `import { SocialPostCard } from '@dimensiondev/ui/SocialPostCard';

<SocialPostCard data={parseSocialPostPayload(payload)} />`,
                },
                {
                    label: 'post, text only',
                    description: 'X post without media or stats.',
                    render: <SocialPostCardTextOnlyDemo />,
                    usage: `<SocialPostCard data={data} />`,
                },
                {
                    label: 'in a user message',
                    description:
                        'The card attached to a user turn (compact), sharing one bubble with what the user typed.',
                    render: <UserMessageWithCardDemo />,
                    usage: `import { composeUserMessageText } from '@dimensiondev/ui/userClientTools';

send(composeUserMessageText({ name: '@firefly/social-post', payload }, 'Summarize this post'));`,
                },
            ],
        },
        {
            slug: 'social-profile',
            title: 'Social Profile',
            description:
                'Live @dimensiondev/ui/SocialProfileCard and ChannelClientCard — @firefly/social-profile and @firefly/social-channel. Like social-post, the payloads carry the rendered fields; the link is derived from source + handle / id. The same cards ride in a user message when someone asks the agent about a profile or channel from Firefly.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment in an assistant reply.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.socialProfile} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/social-profile
{"source":"lens","handle":"…","displayName":"…"}
\`\`\`
-->`,
                },
                {
                    label: 'profile',
                    description: 'Avatar, name with source icon, handle, bio and follower counts.',
                    render: <SocialProfileCardDemo />,
                    usage: `import { SocialProfileCard } from '@dimensiondev/ui/SocialProfileCard';

<SocialProfileCard data={data} />`,
                },
                {
                    label: 'channel',
                    description: 'Channel image, name with source icon, member count and description.',
                    render: <ChannelClientCardDemo />,
                    usage: `import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';

<ChannelClientCard data={data} />`,
                },
            ],
        },
        {
            slug: 'wallet-card',
            title: 'Wallet Card',
            description:
                'Live @dimensiondev/ui/WalletCard — a compact wallet identity card (avatar, name, address, net worth, linked social platforms) that links to the Firefly wallet profile. The payload carries identity only: address (a 0x EVM address or a base58 Solana address — resolve ENS first). The card fetches /v2/wallet/profileinfo plus /v1/wallet/portfolio/summary (EVM net worth) itself.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live EVM wallet by address.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.walletCard} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/wallet-card
{"address":"0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"}
\`\`\`
-->`,
                },
                {
                    label: 'linked',
                    description: 'Name, net worth and a row of linked-platform icons (X / Farcaster / Lens / Bluesky).',
                    render: <WalletCardLinkedDemo />,
                    usage: `import { WalletCard } from '@dimensiondev/ui/WalletCard';

<WalletCard target={{ address: '0x…', kind: 'evm' }} />`,
                },
                {
                    label: 'bare',
                    description: 'A wallet with no Firefly account and no linked socials — just the short address.',
                    render: <WalletCardBareDemo />,
                    usage: `<WalletCard target={{ address: '0x…', kind: 'evm' }} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <WalletCardPendingDemo />,
                    usage: `<WalletCard target={{ address: '0x…', kind: 'evm' }} data={data} pending />`,
                },
                {
                    label: 'error',
                    description: 'The zero address returns an empty profile and the card shows an error with a retry.',
                    render: <WalletCardErrorDemo />,
                    usage: `<WalletCard target={{ address: '0x0000…0000', kind: 'evm' }} />`,
                },
            ],
        },
        {
            slug: 'transaction-card',
            title: 'Transaction Card',
            description:
                'Live @dimensiondev/ui/TransactionCard — a compact on-chain swap card (from-token → to-token with amounts, the DEX, time, status) that links to the Firefly transaction page. Swaps only for now. The payload carries identity only: chain_id + hash. The card fetches /v1/swap/detail itself.',
            examples: [
                {
                    label: 'html comment',
                    description: 'Canonical firefly-ui comment. Live swap by chain id + hash.',
                    render: <MarkdownDemo source={CLIENT_TOOL_SAMPLES.transactionCard} />,
                    usage: `<!-- firefly-ui
\`\`\`@firefly/transaction-card
{"chain_id":1,"hash":"0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b"}
\`\`\`
-->`,
                },
                {
                    label: 'swap',
                    description: 'From-token → to-token with UI amounts, DEX name + logo, and the block date.',
                    render: <TransactionSwapDemo />,
                    usage: `import { TransactionCard } from '@dimensiondev/ui/TransactionCard';

<TransactionCard target={{ chainId: 1, hash: '0x…' }} />`,
                },
                {
                    label: 'failed',
                    description: 'A reverted swap — the status renders in red.',
                    render: <TransactionFailedDemo />,
                    usage: `<TransactionCard target={{ chainId: 1, hash: '0x…' }} />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <TransactionPendingDemo />,
                    usage: `<TransactionCard target={{ chainId: 1, hash: '0x…' }} data={data} pending />`,
                },
                {
                    label: 'error',
                    description: 'An unknown hash returns no swap and the card shows an error with a retry.',
                    render: <TransactionErrorDemo />,
                    usage: `<TransactionCard target={{ chainId: 1, hash: '0x0000…0000' }} />`,
                },
            ],
        },
        {
            slug: 'price-chart',
            title: 'Price Chart',
            description:
                'Live @dimensiondev/ui/PriceChartCard — same PriceChart as token detail (/token/dex|cex). Pass ticker + CoinGecko id (+ optional range) and the card fetches /v2/token/token_market_chart plus the CoinGecko logo from /v2/token/single_token. You can still pass records to skip the series request. Range chips refetch. Recharts loads behind Suspense.',
            examples: [
                {
                    label: 'token figure',
                    description: 'Live ETH from Firefly. Range chips refetch 24h / 7d / 30d. Hover pins a point.',
                    render: <PriceChartCardDemo />,
                    usage: `import { PriceChartCard } from '@dimensiondev/ui/PriceChartCard';

<PriceChartCard ticker="ETH" id="ethereum" title="Ethereum" range="7d" />`,
                },
                {
                    label: 'bitcoin',
                    description: 'Same card with id="bitcoin". Stroke follows the live window.',
                    render: <PriceChartCardDownDemo />,
                    usage: `<PriceChartCard ticker="BTC" id="bitcoin" title="Bitcoin" range="7d" />`,
                },
                {
                    label: 'pending',
                    description: 'Forced skeleton — same state as an in-flight fetch.',
                    render: <PriceChartCardPendingDemo />,
                    usage: `<PriceChartCard ticker="ETH" price="-" records={[]} range="7d" pending />`,
                },
                {
                    label: 'empty',
                    description: 'Settled payload with no points — no JSON leak, no fake series.',
                    render: <PriceChartCardEmptyDemo />,
                    usage: `<PriceChartCard ticker="ETH" price="-" records={[]} range="7d" />`,
                },
                {
                    label: 'error',
                    description:
                        'Unsupported id — the series request rejects and the card shows an error with a retry, not a blank "no data".',
                    render: <PriceChartCardErrorDemo />,
                    usage: `<PriceChartCard ticker="FOO" id="unsupported-token-demo" range="7d" />
// or force it: <PriceChartCard ticker="FOO" records={[]} range="7d" error />`,
                },
                {
                    label: 'compact line',
                    description:
                        'Live @dimensiondev/ui/SimplePriceChart — ETH 24h from the same Firefly series helper.',
                    render: <SimplePriceChartDemo />,
                    usage: `import { SimplePriceChart } from '@dimensiondev/ui/SimplePriceChart';

<SimplePriceChart records={records} variant="line" className="size-full" />`,
                },
            ],
        },
        {
            slug: 'market-chart',
            title: 'Market Chart',
            description:
                'Live @dimensiondev/ui/MarketChartCard — drawn from a market_data `chart` result (firefly_agent doc/api.md "Market charts"). The agent writes nothing: collectMarketCharts reads every finished call in the turn, a later read of the same chart replacing the earlier one, and AssistantMessage places one card per chart after the first text. Each chart maps to a view in marketChart.ts (level, flow, count, zones, spread, composition, share); a chart without one falls back to one tab per series. The header carries the category, row interval and date range; the about text opens from the info button. Hovering the plot moves the headline, its change and the legend values to that row.',
            examples: [
                {
                    label: 'spread',
                    description:
                        'Funding rate: every exchange overlaid around the zero baseline; a legend chip brings its line forward and drives the headline. bitmex stops arriving partway through.',
                    render: <MarketChartCardDemo />,
                    usage: `import { collectMarketCharts } from '@dimensiondev/ui/marketChart';
import { MarketChartCard } from '@dimensiondev/ui/MarketChartCard';

collectMarketCharts(message.parts).map((chart) => <MarketChartCard key={chart.chart} chart={chart} />);`,
                },
                {
                    label: 'flow',
                    description:
                        'ETF flows: signed bars on trading days with total net assets as a line on its own axis; the headline adds the period net.',
                    render: <MarketChartCardFlowsDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'composition',
                    description:
                        'Stablecoin supply: the four largest coins stacked with the rest as Others, shares in the legend. The result carries stale, so the header shows the badge.',
                    render: <MarketChartCardStaleDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'zones',
                    description: 'Fear and Greed: the line over its five bands, with the current band as a badge.',
                    render: <MarketChartCardZonesDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'level',
                    description: 'Total market cap as an area with 24h volume as low bars underneath.',
                    render: <MarketChartCardLevelDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'count',
                    description: 'Daily transactions as bars with the 30-day average line and the BTC price overlay.',
                    render: <MarketChartCardCountDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'share',
                    description:
                        'ETH staking ratio: a split bar and the staked share over time, with the change in points.',
                    render: <MarketChartCardShareDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'panels',
                    description:
                        'Hong Kong BTC ETFs: flows in BTC and net assets in USD are separate tabs, since their units differ.',
                    render: <MarketChartCardPanelsDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
                {
                    label: 'fallback',
                    description: 'A chart with no view yet gets one tab per series, the way every chart used to.',
                    render: <MarketChartCardFallbackDemo />,
                    usage: `<MarketChartCard chart={chart} />`,
                },
            ],
        },
    ],
};
