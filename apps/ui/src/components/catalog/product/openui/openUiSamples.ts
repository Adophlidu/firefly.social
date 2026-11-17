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
    streaming: `Ethereum beat Bitcoin over the month.

${fence(COMPARISON)}

Both numbers come from the last 30 daily closes.`,
} as const;
