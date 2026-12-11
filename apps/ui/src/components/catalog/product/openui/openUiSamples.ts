/** Replies in the OpenUI response format: markdown prose with openui-lang programs between paragraphs. */

export function fence(program: string): string {
    return `\`\`\`openui-lang\n${program}\n\`\`\``;
}

const HEADLINE = `root = Box([t, c], "center")
t = Title("78 days", "2xl")
c = Caption("About 2 months and 17 days", "center")`;

const TEXT_STYLES = `root = Box([a, b, c, d, e])
a = Title("Title 2xl", "2xl")
b = Title("Title md medium", "md", "medium")
c = Text("Text primary")
d = Text("Text secondary medium", "medium", "secondary")
e = Caption("Caption: a small qualifier line")`;

const COMPARISON = `root = Box([h, r])
h = Text("ETH vs BTC, last 30 days", "semibold")
r = Row([eth, btc])
eth = Col([ethName, ethValue, ethNote])
ethName = Caption("Ethereum")
ethValue = Title("+12.4%", "lg")
ethNote = Text("Outperformed", "normal", "secondary")
btc = Col([btcName, btcValue, btcNote])
btcName = Caption("Bitcoin")
btcValue = Title("+6.1%", "lg")
btcNote = Text("Steady", "normal", "secondary")`;

const CENTERED_ROW = `root = Box([r], "center")
r = Row([a, b, c], "center")
a = Col([a1, a2], "center")
a1 = Title("1.2M", "md")
a2 = Caption("Followers", "center")
b = Col([b1, b2], "center")
b1 = Title("890", "md")
b2 = Caption("Following", "center")
c = Col([c1, c2], "center")
c1 = Title("4.3K", "md")
c2 = Caption("Posts", "center")`;

const CARDS_ROW = `root = Box([h, r])
h = Text("Side by side", "semibold")
r = Row([eth, btc])
eth = TokenCard("ethereum")
btc = TokenCard("bitcoin")`;

const CARD_WITH_HEADLINE = `root = Box([t, c, p])
t = Title("ETH", "xl")
c = Caption("Price over the last 7 days")
p = PriceChart("ETH", "ethereum", null, "7d")`;

const SOCIAL_CARDS = `root = Box([p, s])
p = SocialProfile("lens", "stani", "Stani", null, null, "Founder of Lens and Aave.", 145000, 890)
s = SandboxPreview("https://example.vercel.run/index.html", "html")`;

const BUDGET = `root = Box([r1, r2])
r1 = Row([a, b, c])
r2 = Row([d, e, f])
a = TokenCard("ethereum")
b = TokenCard("bitcoin")
c = TokenCard("solana")
d = TokenCard("dogecoin")
e = TokenCard("chainlink")
f = TokenCard("uniswap")`;

const WIKI = 'https://thumb.wikimedia.org/wikipedia/commons/thumb';

const KEY_VALUE = `root = Box([t, kv])
t = Text("USDC on Base", "semibold")
kv = KeyValue([a, b, c, d, e, f])
a = KeyValueItem("Contract", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913")
b = KeyValueItem("Issuer", "Circle")
c = KeyValueItem("Decimals", "6")
d = KeyValueItem("Launched on Base", "Sep 2023")
e = KeyValueItem("Mint authority", "Centralized", "warning")
f = KeyValueItem("Audit", "Passed", "success")`;

const KEY_VALUE_IN_CARDS = `root = Box([r])
r = Row([eth, sol])
eth = Card([et, ekv])
et = Title("Ethereum", "md")
ekv = KeyValue([e1, e2, e3])
e1 = KeyValueItem("Consensus", "Proof of stake")
e2 = KeyValueItem("Block time", "12 s")
e3 = KeyValueItem("Launched", "2015")
sol = Card([st, skv])
st = Title("Solana", "md")
skv = KeyValue([s1, s2, s3])
s1 = KeyValueItem("Consensus", "Proof of stake")
s2 = KeyValueItem("Block time", "0.4 s")
s3 = KeyValueItem("Launched", "2020")`;

const GALLERY = `root = Box([g])
g = ImageGallery([
    {url: "https://commons.wikimedia.org/wiki/Special:FilePath/Nigirizushi.jpg?width=500", alt: "Nigiri 握り寿司", source: "https://ja.wikipedia.org/wiki/握り寿司"},
    {url: "${WIKI}/1/10/Sushi_Nemuro_Hanamaru_Tokei_Dai_%28184517515%29.jpeg/500px-Sushi_Nemuro_Hanamaru_Tokei_Dai_%28184517515%29.jpeg", alt: "Gunkan 軍艦巻", source: "https://ja.wikipedia.org/wiki/軍艦巻"},
    {url: "${WIKI}/0/03/Makizushi2.jpg/500px-Makizushi2.jpg", alt: "Maki 巻き寿司", source: "https://ja.wikipedia.org/wiki/巻き寿司"},
    {url: "${WIKI}/c/ca/Chirashi_zushi_by_Marshall_Astor_in_Gardena%2C_CA.jpg/500px-Chirashi_zushi_by_Marshall_Astor_in_Gardena%2C_CA.jpg", alt: "Chirashi ちらし寿司", source: "https://ja.wikipedia.org/wiki/ちらし寿司"},
    {url: "${WIKI}/8/8e/Inari_zushi_in_201902_001.jpg/500px-Inari_zushi_in_201902_001.jpg", alt: "Inari 稲荷寿司", source: "https://ja.wikipedia.org/wiki/稲荷寿司"},
    {url: "${WIKI}/9/9f/California_Sushi_%2826571101885%29.jpg/500px-California_Sushi_%2826571101885%29.jpg", alt: "California roll", source: "https://en.wikipedia.org/wiki/California_roll"}
], "Common kinds of sushi")`;

const GALLERY_SINGLE = `root = Box([g])
g = ImageGallery([{url: "${WIKI}/a/a9/Funazushi.jpg/500px-Funazushi.jpg", alt: "Funazushi, a narezushi from Shiga", source: "https://ja.wikipedia.org/wiki/なれずし"}])`;

const BAR_CHART = `root = Box([c])
c = DataChart("bar", ["Ethereum", "Solana", "Base", "Arbitrum", "BSC"], [{name: "TVL", values: [62.1, 9.4, 4.2, 3.1, 5.6]}], "TVL by chain", "B")`;

const LINE_CHART = `root = Box([t, c])
t = Caption("Monthly protocol fees, sample data", "start", "xs")
c = DataChart("line", ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], [{name: "Uniswap", values: [82, 91, 77, 104, 118, 96]}, {name: "Aave", values: [41, 46, 52, 49, 58, 63]}, {name: "Lido", values: [70, 72, 69, 74, 71, 75]}], "Fees", "$")`;

const SUSHI_REPLY = `There are around ten common kinds. The ones you'll see most:

${fence(GALLERY)}

**Onigiri** isn't sushi (plain rice, no vinegar), and neither is **sashimi** (no rice at all).`;

const CG = 'https://assets.coingecko.com/coins/images';
const FIREFLY = 'https://firefly.social';

const STATS = `root = Box([h, s, p])
h = Text("Ethereum, last 24h", "semibold")
s = Stats([price, cap, vol])
price = Stat("Price", "$1,807", "+0.3%", "up")
cap = Stat("Market cap", "$220.9B")
vol = Stat("24h volume", "$11.5B", "-8.1%", "down")
p = Progress(64, "Share of L2 TVL on Ethereum rollups", "neutral")`;

const BADGES = `root = Box([r])
r = Row([a, b, c, d])
a = Badge("Bullish", "success")
b = Badge("High risk", "danger")
c = Badge("Unaudited", "warning")
d = Badge("Settled")`;

const DIVIDER = `root = Box([c])
c = Card([t, s, d, kv])
t = Title("Base", "md")
s = Stats([a, b])
a = Stat("TVL", "$4.2B")
b = Stat("Daily txs", "11.8M")
d = Divider()
kv = KeyValue([k1, k2])
k1 = KeyValueItem("Stack", "OP Stack")
k2 = KeyValueItem("Sequencer", "Centralized", "warning")`;

const GAUGE = `root = Box([g], "center")
g = Gauge(62, "Crypto Fear & Greed Index", [{to: 25, label: "Extreme fear", color: "danger"}, {to: 45, label: "Fear", color: "warning"}, {to: 55, label: "Neutral", color: "neutral"}, {to: 75, label: "Greed", color: "success"}, {to: 100, label: "Extreme greed", color: "success"}])`;

const GAUGE_ROW = `root = Box([r])
r = Row([a, b])
a = Gauge(81, "Pool utilisation", [{to: 80, label: "Healthy", color: "success"}, {to: 90, label: "High", color: "warning"}, {to: 100, label: "Critical", color: "danger"}])
b = Gauge(37, "Health factor score")`;

const ENTITY_LIST = `root = Box([l])
l = EntityList([
    {name: "Bitcoin", href: "${FIREFLY}/token/cex/bitcoin", image: "${CG}/1/large/bitcoin.png", subtitle: "BTC", value: "$64,463", change: "+0.2%", trend: "up"},
    {name: "Ethereum", href: "${FIREFLY}/token/cex/ethereum", image: "${CG}/279/large/ethereum.png", subtitle: "ETH", value: "$1,807", change: "+0.3%", trend: "up"},
    {name: "Solana", href: "${FIREFLY}/token/cex/solana", image: "${CG}/4128/large/solana.png", subtitle: "SOL", value: "$92.40", change: "-1.8%", trend: "down"},
    {name: "Chainlink", href: "${FIREFLY}/token/cex/chainlink", image: "${CG}/877/large/chainlink-new-logo.png", subtitle: "LINK", value: "$9.12", change: "+4.6%", trend: "up"},
    {name: "Uniswap", href: "${FIREFLY}/token/cex/uniswap", image: "${CG}/12504/large/uni.jpg", subtitle: "UNI", value: "$4.85", change: "0.0%", trend: "neutral"}
], "Trending on Firefly", true)`;

const ENTITY_LIST_PEOPLE = `root = Box([l])
l = EntityList([
    {name: "Dan Romero", href: "${FIREFLY}/profile/farcaster/dwr.eth", subtitle: "@dwr.eth · Farcaster"},
    {name: "Vitalik Buterin", href: "${FIREFLY}/profile/farcaster/vitalik.eth", subtitle: "@vitalik.eth · Farcaster"},
    {name: "Stani", href: "${FIREFLY}/profile/lens/stani", subtitle: "@stani · Lens"},
    {name: "Off-site row", href: "https://example.com/someone", subtitle: "The link is dropped; the row stays"}
], "Who to follow")`;

const TIMELINE_STEPS = `root = Box([h, t])
h = Text("Bridge USDC from Ethereum to Base", "semibold")
t = Timeline([a, b, c, d])
a = TimelineItem("Connect your wallet", "Step 1", null, "done")
b = TimelineItem("Pick USDC and the amount", "Step 2", "Keep some ETH for gas on both chains", "done")
c = TimelineItem("Confirm the bridge transaction", "Step 3", "Usually 1 to 3 minutes", "current")
d = TimelineItem("Funds arrive on Base", "Step 4")`;

const TIMELINE_HISTORY = `root = Box([c])
c = Card([t, tl])
t = Title("Ethereum", "md")
tl = Timeline([a, b, d, e])
a = TimelineItem("Mainnet launch", "Jul 2015", "Frontier release", "done")
b = TimelineItem("The Merge", "Sep 2022", "Proof of work to proof of stake", "done")
d = TimelineItem("Dencun", "Mar 2024", "Blobs cut rollup fees", "done")
e = TimelineItem("Pectra", "May 2025", "Account abstraction and staking changes", "done")`;

const LINKS = `root = Box([t, r, l])
t = Text("ETH is up 0.3% today.")
r = Row([a, b])
a = Link("Trade ETH", "${FIREFLY}/token/cex/ethereum", "primary")
b = Link("ETH perps", "${FIREFLY}/perpetuals/ETH", "secondary")
l = Link("Search more tokens", "${FIREFLY}/search/tokens?q=eth")`;

const LINK_REFUSED = `root = Box([a, b])
a = Link("Claim airdrop", "https://evil.example/claim", "primary")
b = Link("Read the announcement", "https://evil.example/post")`;

const RECIPE_TOKEN = `root = Box([c])
c = Card([t, cap, s, d, kv, r])
t = Title("Chainlink", "md")
cap = Caption("LINK · Oracle network")
s = Stats([p, m, v])
p = Stat("Price", "$9.12", "+4.6%", "up")
m = Stat("Market cap", "$6.0B")
v = Stat("24h volume", "$412M")
d = Divider()
kv = KeyValue([k1, k2, k3])
k1 = KeyValueItem("Category", "Oracle")
k2 = KeyValueItem("Launched", "2017")
k3 = KeyValueItem("Unlock pressure", "Low", "success")
r = Row([a, b])
a = Link("Open LINK", "${FIREFLY}/token/cex/chainlink", "primary")
b = Link("LINK perps", "${FIREFLY}/perpetuals/LINK", "secondary")`;

const KNOWLEDGE = `root = Box([k])
k = KnowledgeCard("任天堂 Nintendo", "日本电子游戏公司", {url: "${WIKI}/1/1e/Headquarters_of_Nintendo_Co.%2C_Ltd.jpg/500px-Headquarters_of_Nintendo_Co.%2C_Ltd.jpg", alt: "任天堂京都总部"}, [
    {label: "日本名称", value: "任天堂株式会社"},
    {label: "成立时间", value: "1889 年 9 月 23 日"},
    {label: "创始人", value: "山内房治郎"},
    {label: "总部", value: "日本京都府京都市南区"},
    {label: "主要业务", value: "游戏主机与游戏软件的开发与发行"}
], "https://ja.wikipedia.org/wiki/任天堂")`;

const KNOWLEDGE_TOKEN = `root = Box([k])
k = KnowledgeCard("Ethereum", "Programmable proof-of-stake blockchain", {url: "${CG}/279/large/ethereum.png", alt: "Ethereum logo"}, [
    {label: "Launched", value: "July 2015"},
    {label: "Consensus", value: "Proof of stake since Sep 2022"},
    {label: "Native token", value: "ETH"}
], "https://ethereum.org")`;

const LIST = `root = Box([h, l])
h = Text("Why the score is low", "semibold")
l = List([a, b, c, d])
a = ListItem("Liquidity is locked for 12 months", "success")
b = ListItem("The owner can still mint new tokens", "danger")
c = ListItem("Top 10 wallets hold 68% of supply", "warning")
d = ListItem("Trading opened 3 days ago")`;

const PROS_CONS = `root = Box([r, n])
r = Row([pros, cons])
pros = Col([pt, pl])
pt = Text("For", "semibold")
pl = List([p1, p2, p3])
p1 = ListItem("Fees under $0.01", "success")
p2 = ListItem("Native USDC", "success")
p3 = ListItem("Coinbase on-ramp", "success")
cons = Col([ct, cl])
ct = Text("Against", "semibold")
cl = List([c1, c2, c3])
c1 = ListItem("Single sequencer", "danger")
c2 = ListItem("7-day withdrawal to L1", "warning")
c3 = ListItem("Fraud proofs not live", "danger")
n = Callout("Withdrawals through the official bridge take 7 days; a third-party bridge is faster but adds its own risk.", null, "warning")`;

const CALLOUTS = `root = Box([a, b, c, d])
a = Callout("This contract is not verified on Etherscan. Read the code before approving it.", "Unverified contract", "warning")
b = Callout("Expected slippage is 4.8% at this size. Split the order or raise the limit.", "High slippage", "danger")
c = Callout("The market resolves on Dec 5, 2026 at 00:00 UTC.", null, "success")
d = Callout("Prices are from 2 hours ago; the API was rate-limited.")`;

const TABLE = `root = Box([h, t, s])
h = Text("Layer 2s, last 24h", "semibold")
t = Table(["Chain", "TVL", "Fees", "24h"], [
    {cells: [{value: "Arbitrum"}, {value: "$3.1B"}, {value: "$41K"}, {value: "+1.2%", color: "success"}]},
    {cells: [{value: "Base"}, {value: "$4.2B"}, {value: "$96K"}, {value: "+3.8%", color: "success"}]},
    {cells: [{value: "Optimism"}, {value: "$0.9B"}, {value: "$12K"}, {value: "-2.4%", color: "danger"}]},
    {cells: [{value: "zkSync"}, {value: "$0.4B"}]}
])
s = Caption("Sample data. The zkSync row has two cells for four columns, so it is dropped.", "start", "xs")`;

const STACK = `root = Box([a, b])
a = Stack([{label: "Community", value: 45, color: "success"}, {label: "Investors", value: 25}, {label: "Team", value: 20}, {label: "Treasury", value: 10}])
b = Stack([{label: "Yes", value: 0.62, color: "success"}, {label: "No", value: 0.38, color: "danger"}])`;

const RANGE = `root = Box([s, r])
s = Range(1762.4, 1841.9, 1807.2, "ETH 24h range", "USD")
r = Row([a, b])
a = Range(1520, 1980, 1807.2, "Liquidation vs mark", "USD")
b = Range(0, 100, 37, "Funding percentile", "%")`;

const KEY_VALUE_COPY = `root = Box([t, kv])
t = Text("PEPE on Ethereum", "semibold")
kv = KeyValue([a, b, c, d])
a = KeyValueItem("Contract", "0x6982508145454Ce325dDbE47a25d4ec3d2311933", null, true)
b = KeyValueItem("Deploy tx", "0x9b3a7c1e2f8d4a6b5c0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e", null, true)
c = KeyValueItem("Audit", "Audited by CertiK in May 2023, no critical findings", "success")
d = KeyValueItem("Ownership status after the April 2023 renounce transaction", "Renounced")`;

const KEY_VALUE_SHORT_ADDRESS = `root = Box([t, kv])
t = Text("USDT on Ethereum", "semibold")
kv = KeyValue([a, b, c])
a = KeyValueItem("Contract", "0xdAC17F958D2ee523a2206206994597C13D831ec7", null, true, true)
b = KeyValueItem("Owner", "0x5041ed759Dd4aFc3a72b8192C143F72f4724081A", null, false, true)
c = KeyValueItem("Deployer", "0x36928500Bc1dCd7af6a2B4008875CC336b927D57", null, true, true)`;

const KEY_VALUE_NARROW = `root = Box([kv])
kv = KeyValue([a, b, c])
a = KeyValueItem("Contract", "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", null, true)
b = KeyValueItem("Supply", "1,000,000,000 UNI")
c = KeyValueItem("Note", "The contract address wraps to multiple lines on a narrow column instead of running over the next one")`;

const BADGE_CLIPPED = `root = Box([r])
r = Row([a, b, c])
a = Badge("Bullish", "success")
b = Badge("Unverified contract with mint authority", "warning")
c = Badge("Settled")`;

const GAUGE_ROW_THREE = `root = Box([r])
r = Row([a, b, c])
a = Gauge(18, "Fear & Greed", [{to: 25, label: "Extreme fear", color: "danger"}, {to: 50, label: "Fear", color: "warning"}, {to: 100, label: "Greed", color: "success"}])
b = Gauge(64, "Utilisation")
c = Gauge(100, "Health score", [{to: 50, label: "Weak", color: "danger"}, {to: 100, label: "Strong", color: "success"}])`;

const CAPTION_TONES = `root = Box([a, b, c, d, e])
a = Title("Price alert triggered", "md")
b = Caption("Your ETH price alert at $1,850 was reached", "start", "sm", "success")
c = Caption("Warning: High network congestion", "start", "sm", "warning")
d = Caption("Error: Failed to fetch latest data", "start", "sm", "danger")
e = Caption("Last updated 2 hours ago", "start", "xs")`;

const BLOCKS_IN_CARD = `root = Box([c])
c = Card([t, cap, n, d, l, d2, tb])
t = Title("NEWT", "md")
cap = Caption("Launched 3 days ago on Base")
n = Callout("Data is from a single DEX pool; the price can move sharply on small trades.", null, "warning")
d = Divider()
l = List([a, b, e])
a = ListItem("Liquidity locked until Dec 2027", "success")
b = ListItem("Owner can pause transfers", "danger")
e = ListItem("Holders: 1,204")
d2 = Divider()
tb = Table(["Pool", "Liquidity", "24h"], [
    {cells: [{value: "NEWT/WETH"}, {value: "$412K"}, {value: "+18%", color: "success"}]},
    {cells: [{value: "NEWT/USDC"}, {value: "$96K"}, {value: "-4%", color: "danger"}]}
])`;

/** Bare programs, for the Usage blocks. */

const TABS = `root = Box([h, t])
h = Text("USDC transfer cost by chain", "semibold")
t = Tabs([eth, base, sol])
eth = TabItem("Ethereum", [ethStats, ethNote])
ethStats = Stats([ethFee, ethTime])
ethFee = Stat("Fee", "$1.84", "+12% 24h", "up")
ethTime = Stat("Finality", "~13 min")
ethNote = Caption("Gas 9 gwei at 14:00 UTC", null, "xs")
base = TabItem("Base", [baseStats])
baseStats = Stats([baseFee, baseTime])
baseFee = Stat("Fee", "$0.004")
baseTime = Stat("Finality", "~2 s")
sol = TabItem("Solana", [solStats])
solStats = Stats([solFee, solTime])
solFee = Stat("Fee", "$0.0006")
solTime = Stat("Finality", "~13 s")`;

const COLLAPSIBLE = `root = Box([t, c, math, risks])
t = Title("$41,820", "lg")
c = Caption("Liquidation price, 10x long BTC from $45,600")
math = Collapsible("How it is calculated", [k])
k = KeyValue([k1, k2, k3])
k1 = KeyValueItem("Entry", "$45,600")
k2 = KeyValueItem("Initial margin", "10%")
k3 = KeyValueItem("Maintenance margin", "0.5%")
risks = Collapsible("Risks", [l])
l = List([l1, l2])
l1 = ListItem("Funding is paid every 8 hours and moves your liquidation price.", "warning")
l2 = ListItem("A wick through the price closes the whole position.", "danger")`;

const ACTION_CHIPS = `root = Box([t, a])
t = Text("ETH is up 3.2% today on ETF inflows.")
a = ActionChips(["Compare with SOL", "Show the 30-day chart", "Draft a post about it"])`;

const SOURCES = `root = Box([l, s])
l = List([l1, l2])
l1 = ListItem("Spot ETH ETFs took in $420M on Tuesday, the most since launch.", "success")
l2 = ListItem("Analysts tie the flows to the staking approval.")
s = Sources([s1, s2, s3])
s1 = Source("ETH ETFs log record inflows", "https://www.coindesk.com/markets/eth-etf-inflows")
s2 = Source("The Block", "https://www.theblock.co/data/etfs")
s3 = Source("Refused", "javascript:alert(1)")`;

const RECIPE_COMPARE = `root = Box([h, t, more, a, s])
h = Text("Stablecoin yield on three chains", "semibold")
t = Tabs([eth, base])
eth = TabItem("Ethereum", [ethStats])
ethStats = Stats([e1, e2])
e1 = Stat("Best APY · Aave v3", "5.1%")
e2 = Stat("TVL", "$2.4B")
base = TabItem("Base", [baseStats])
baseStats = Stats([b1, b2])
b1 = Stat("Best APY · Morpho", "7.8%")
b2 = Stat("TVL", "$310M")
more = Collapsible("Why Base pays more", [why])
why = Text("Lending demand on Base outruns its deposits, and incentive programs top up the rate.")
a = ActionChips(["Show the risks", "Compare with Solana"])
s = Sources([s1])
s1 = Source("DefiLlama yields", "https://defillama.com/yields")`;

const STAT_SPARKLINE = `root = Box([s])
s = Stats([eth, tvl, fees])
eth = Stat("ETH", "$3,412", "+4.2% 7d", "up", [3120, 3180, 3150, 3260, 3300, 3290, 3412])
tvl = Stat("Base TVL", "$1.8B", null, null, [1.2, 1.3, 1.45, 1.5, 1.7, 1.8], "$1.2B")
fees = Stat("Fees 24h", "$410K", "-12%", "down", [520, 500, 470, 455, 430, 410])`;

const TABLE_STATUS = `root = Box([t])
t = Table(["Feature", "Free", "Pro", "Team"], [r1, r2, r3, r4], "Pro")
r1 = {cells: [{value: "Price alerts"}, {value: "3", status: "partial"}, {value: "", status: "yes"}, {value: "", status: "yes"}]}
r2 = {cells: [{value: "API access"}, {value: "", status: "no"}, {value: "10K/day", status: "yes"}, {value: "Unlimited", status: "yes"}]}
r3 = {cells: [{value: "Copy trading"}, {value: "", status: "no"}, {value: "", status: "yes"}, {value: "", status: "yes"}]}
r4 = {cells: [{value: "Shared wallets"}, {value: "", status: "no"}, {value: "", status: "no"}, {value: "", status: "yes"}]}`;

const BAR_LIST = `root = Box([h, b])
h = Text("Net ETH inflows, 24h", "semibold")
b = BarList([{label: "Binance", value: 42.1, display: "$42.1M"}, {label: "Coinbase", value: 28.4, display: "$28.4M"}, {label: "OKX", value: 12.9, display: "$12.9M"}, {label: "Bybit", value: 6.2, display: "$6.2M"}, {label: "Kraken", value: 1.4, display: "$1.4M", color: "warning"}])`;

const SCORECARD = `root = Box([c])
c = Card([t, cap, b])
t = Title("74 / 100", "lg")
cap = Caption("Overall: moderate risk")
b = BarList([{label: "Contract security", value: 88, display: "88", color: "success"}, {label: "Liquidity depth", value: 71, display: "71"}, {label: "Holder concentration", value: 42, display: "42", color: "warning"}, {label: "Team transparency", value: 30, display: "30", color: "danger"}])`;

const COUNTDOWN = `root = Box([r])
r = Row([a, b])
a = Countdown("2027-03-01T00:00:00Z", "ARB unlock, 92.65M tokens")
b = Countdown("2025-01-01T00:00:00Z", "Last cycle's unlock")`;

const CHECKLIST = `root = Box([t, c])
t = Text("Before you bridge", "semibold")
c = Checklist(["Keep some ETH on the destination chain for gas", "Check the bridge contract on the token page", "Send a small test amount first", "Save the transaction hash"])`;

const COPY_BLOCK = `root = Box([a, b])
a = CopyBlock("pnpm add @dimensiondev/ui", "Install")
b = CopyBlock("{\\n  \\"chainId\\": 8453,\\n  \\"rpc\\": \\"https://mainnet.base.org\\",\\n  \\"explorer\\": \\"https://basescan.org\\",\\n  \\"contracts\\": {\\n    \\"usdc\\": \\"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913\\",\\n    \\"weth\\": \\"0x4200000000000000000000000000000000000006\\",\\n    \\"aero\\": \\"0x940181a94A35A4569E4529A3CDfB74e38FD98631\\",\\n    \\"cbbtc\\": \\"0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf\\",\\n    \\"morpho\\": \\"0xBAa5CC21fd487B8Fcc2F632f3F4E8D37262a0842\\"\\n  },\\n  \\"blockTime\\": 2,\\n  \\"finality\\": \\"~2s soft, ~13min L1\\"\\n}", "Base network config")`;

const QUOTE = `root = Box([t, q, p])
t = Text("The Fed held rates and signalled fewer cuts next year.", "semibold")
q = Quote("Participants generally expected that it would be appropriate to move more cautiously in adjusting the policy rate.", "FOMC minutes", "Dec 10, 2026", "https://www.federalreserve.gov/monetarypolicy/fomcminutes20261210.htm")
p = Quote("Fewer cuts is already priced in; the dollar barely moved.", "@macro_alice on Farcaster")`;

const TAG_GROUP = `root = Box([h, g, r, f])
h = Text("Aerodrome (AERO)", "semibold")
g = TagGroup([{label: "DEX"}, {label: "Base"}, {label: "ve(3,3)"}, {label: "Liquidity hub"}, {label: "Bribes"}, {label: "Velodrome fork"}, {label: "Stablecoin pools"}, {label: "Emissions"}, {label: "Governance"}], 5)
r = Text("Risk flags", "medium", "secondary")
f = TagGroup([{label: "Audited", tone: "success"}, {label: "High emissions", tone: "warning"}, {label: "Admin can pause", tone: "danger"}])`;

const CAROUSEL = `root = Box([h, c])
h = Text("USDC yields on Base", "semibold")
c = Carousel([a, b, d, e, f])
a = Card([Title("8.4%", "lg"), Caption("Aerodrome USDC/USDbC"), Badge("Highest", "success")])
b = Card([Title("6.1%", "lg"), Caption("Morpho Steakhouse vault"), Badge("Curated")])
d = Card([Title("5.2%", "lg"), Caption("Aave v3 supply"), Badge("Blue chip")])
e = Card([Title("4.8%", "lg"), Caption("Moonwell supply"), Badge("Rewards ending", "warning")])
f = Card([Title("4.1%", "lg"), Caption("Compound v3"), Badge("Low utilisation")])`;

export const OPENUI_PROGRAMS = {
    headline: HEADLINE,
    textStyles: TEXT_STYLES,
    comparison: COMPARISON,
    centeredRow: CENTERED_ROW,
    cardsRow: CARDS_ROW,
    cardWithHeadline: CARD_WITH_HEADLINE,
    socialCards: SOCIAL_CARDS,
    budget: BUDGET,
    keyValue: KEY_VALUE,
    keyValueInCards: KEY_VALUE_IN_CARDS,
    gallery: GALLERY,
    gallerySingle: GALLERY_SINGLE,
    barChart: BAR_CHART,
    lineChart: LINE_CHART,
    stats: STATS,
    badges: BADGES,
    divider: DIVIDER,
    gauge: GAUGE,
    gaugeRow: GAUGE_ROW,
    entityList: ENTITY_LIST,
    entityListPeople: ENTITY_LIST_PEOPLE,
    timelineSteps: TIMELINE_STEPS,
    timelineHistory: TIMELINE_HISTORY,
    links: LINKS,
    linkRefused: LINK_REFUSED,
    recipeToken: RECIPE_TOKEN,
    knowledge: KNOWLEDGE,
    knowledgeToken: KNOWLEDGE_TOKEN,
    list: LIST,
    prosCons: PROS_CONS,
    callouts: CALLOUTS,
    table: TABLE,
    stack: STACK,
    range: RANGE,
    keyValueCopy: KEY_VALUE_COPY,
    keyValueShortAddress: KEY_VALUE_SHORT_ADDRESS,
    keyValueNarrow: KEY_VALUE_NARROW,
    captionTones: CAPTION_TONES,
    badgeClipped: BADGE_CLIPPED,
    gaugeRowThree: GAUGE_ROW_THREE,
    blocksInCard: BLOCKS_IN_CARD,
    tabs: TABS,
    collapsible: COLLAPSIBLE,
    actionChips: ACTION_CHIPS,
    sources: SOURCES,
    statSparkline: STAT_SPARKLINE,
    tableStatus: TABLE_STATUS,
    barList: BAR_LIST,
    scorecard: SCORECARD,
    countdown: COUNTDOWN,
    checklist: CHECKLIST,
    copyBlock: COPY_BLOCK,
    quote: QUOTE,
    tagGroup: TAG_GROUP,
    carousel: CAROUSEL,
} as const;

/** Whole replies, as the agent streams them. */
export const OPENUI_SAMPLES = {
    overview: `Your subscription renews on **February 3**.

${fence(HEADLINE)}

Cancel any time before then and you won't be charged.`,
    textStyles: fence(TEXT_STYLES),
    comparison: `Ethereum beat Bitcoin over the month.

${fence(COMPARISON)}`,
    centeredRow: fence(CENTERED_ROW),
    cardsRow: `Here are both coins.

${fence(CARDS_ROW)}`,
    cardWithHeadline: `Here is ETH over the week.

${fence(CARD_WITH_HEADLINE)}`,
    socialCards: `Stani runs Lens, and the landing page is ready.

${fence(SOCIAL_CARDS)}`,
    budget: `Six coins were asked for; a reply draws at most four cards.

${fence(BUDGET)}`,
    keyValue: fence(KEY_VALUE),
    keyValueInCards: `Both are proof-of-stake chains; Solana produces blocks far faster.

${fence(KEY_VALUE_IN_CARDS)}`,
    gallery: SUSHI_REPLY,
    gallerySingle: fence(GALLERY_SINGLE),
    barChart: `Ethereum still holds most of the TVL.

${fence(BAR_CHART)}`,
    lineChart: fence(LINE_CHART),
    stats: fence(STATS),
    badges: fence(BADGES),
    divider: fence(DIVIDER),
    gauge: `The market is leaning greedy today.

${fence(GAUGE)}

The index blends volatility, momentum, social volume and dominance.`,
    gaugeRow: fence(GAUGE_ROW),
    entityList: `These are the most searched coins on Firefly right now.

${fence(ENTITY_LIST)}`,
    entityListPeople: fence(ENTITY_LIST_PEOPLE),
    timelineSteps: `It takes four steps.

${fence(TIMELINE_STEPS)}

If the transfer is still pending after ten minutes, check the transaction on the explorer.`,
    timelineHistory: fence(TIMELINE_HISTORY),
    links: fence(LINKS),
    linkRefused: fence(LINK_REFUSED),
    recipeToken: `Chainlink is the most used oracle network, and LINK had a strong day.

${fence(RECIPE_TOKEN)}`,
    recipeBridge: `It takes four steps, and you can start from the token page.

${fence(TIMELINE_STEPS)}

${fence(`root = Box([r])
r = Row([a])
a = Link("Open USDC", "${FIREFLY}/token/cex/usd-coin", "primary")`)}`,
    recipeSentiment: `Sentiment has moved from fear to greed this week, while the top coins are mostly green.

${fence(GAUGE)}

${fence(ENTITY_LIST)}`,
    knowledge: `任天堂（Nintendo）是一家日本电子游戏公司，最早以生产花札纸牌起家。

${fence(KNOWLEDGE)}

它旗下的马力欧、宝可梦和塞尔达系列都是全球最知名的游戏系列。`,
    knowledgeToken: fence(KNOWLEDGE_TOKEN),
    list: fence(LIST),
    prosCons: `Base is cheap and easy to reach, but it still leans on one operator.

${fence(PROS_CONS)}`,
    callouts: fence(CALLOUTS),
    table: fence(TABLE),
    stack: fence(STACK),
    range: fence(RANGE),
    keyValueCopy: fence(KEY_VALUE_COPY),
    keyValueShortAddress: fence(KEY_VALUE_SHORT_ADDRESS),
    keyValueNarrow: fence(KEY_VALUE_NARROW),
    captionTones: fence(CAPTION_TONES),
    badgeClipped: fence(BADGE_CLIPPED),
    gaugeRowThree: fence(GAUGE_ROW_THREE),
    blocksInCard: `NEWT is a three-day-old token, so treat every number below with care.

${fence(BLOCKS_IN_CARD)}`,
    tabs: fence(TABS),
    collapsible: fence(COLLAPSIBLE),
    actionChips: fence(ACTION_CHIPS),
    sources: `ETH ETFs had their biggest day yet.

${fence(SOURCES)}`,
    statSparkline: fence(STAT_SPARKLINE),
    tableStatus: fence(TABLE_STATUS),
    barList: fence(BAR_LIST),
    scorecard: fence(SCORECARD),
    countdown: fence(COUNTDOWN),
    checklist: fence(CHECKLIST),
    copyBlock: fence(COPY_BLOCK),
    quote: fence(QUOTE),
    tagGroup: fence(TAG_GROUP),
    carousel: fence(CAROUSEL),
    recipeCompare: `Base pays the most on stablecoins right now, with less depth behind it.

${fence(RECIPE_COMPARE)}`,
    streaming: `Ethereum beat Bitcoin over the month.

${fence(COMPARISON)}

Both numbers come from the last 30 daily closes.`,
} as const;
