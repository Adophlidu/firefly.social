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
t = Caption("Monthly protocol fees, sample data")
c = DataChart("line", ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"], [{name: "Uniswap", values: [82, 91, 77, 104, 118, 96]}, {name: "Aave", values: [41, 46, 52, 49, 58, 63]}, {name: "Lido", values: [70, 72, 69, 74, 71, 75]}], "Fees", "$")`;

const SUSHI_REPLY = `There are around ten common kinds. The ones you'll see most:

${fence(GALLERY)}

**Onigiri** isn't sushi (plain rice, no vinegar), and neither is **sashimi** (no rice at all).`;

/** Bare programs, for the Usage blocks. */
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
    streaming: `Ethereum beat Bitcoin over the month.

${fence(COMPARISON)}

Both numbers come from the last 30 daily closes.`,
} as const;
