import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { openUiCardName, openUiCards } from '#/openui/cards.js';
import { RenderClientToolContext } from '#/ClientToolCard.js';
import { fireflyOpenUiLibrary } from '#/openui/library.js';
import { OpenUiBlock } from '#/openui/OpenUiBlock.js';
import { createParser } from '#/openui/reactLang.js';

const parser = createParser(fireflyOpenUiLibrary.toJSONSchema());

function propsOf(program: string): Record<string, unknown> {
    const result = parser.parse(program);
    expect(result.meta.errors).toEqual([]);
    const card = (result.root?.props.children as Array<{ props: Record<string, unknown> }>)[0];
    return card?.props ?? {};
}

describe('OpenUI cards', () => {
    it('names a component after its client tool', () => {
        expect(openUiCardName('@firefly/price-chart')).toBe('PriceChart');
        expect(openUiCardName('@firefly/token-card')).toBe('TokenCard');
    });

    it('covers the whole client-tool catalog', () => {
        expect(openUiCards).toHaveLength(17);
    });

    it('takes required arguments first, then optional ones', () => {
        expect(propsOf('root = Box([c])\nc = PriceChart("ETH", "ethereum", null, "7d")')).toMatchObject({
            ticker: 'ETH',
            id: 'ethereum',
            range: '7d',
        });
        expect(propsOf('root = Box([c])\nc = SocialProfile("farcaster", "dwr", "Dan Romero")')).toMatchObject({
            source: 'farcaster',
            handle: 'dwr',
            displayName: 'Dan Romero',
        });
    });

    it('reads a nested object argument', () => {
        const props = propsOf(
            'root = Box([c])\nc = SocialPost("lens", "abc", {displayName: "What is", handle: "what_is"}, "hello")',
        );
        expect(props).toMatchObject({ author: { displayName: 'What is', handle: 'what_is' }, text: 'hello' });
    });

    it('reads arrays of objects for the gallery and the chart', () => {
        expect(
            propsOf('root = Box([c])\nc = ImageGallery([{url: "https://a.test/1.jpg", alt: "Nigiri"}], "Sushi")'),
        ).toMatchObject({ images: [{ url: 'https://a.test/1.jpg', alt: 'Nigiri' }], title: 'Sushi' });
        expect(
            propsOf('root = Box([c])\nc = DataChart("bar", ["A", "B"], [{name: "TVL", values: [1, 2]}], null, "$")'),
        ).toMatchObject({ kind: 'bar', labels: ['A', 'B'], series: [{ name: 'TVL', values: [1, 2] }], unit: '$' });
    });

    it('drops a card that misses a required argument, and keeps its siblings', () => {
        const result = parser.parse('root = Box([a, b])\na = PerpsCard()\nb = Title("ok")');
        expect(result.meta.errors.map((error) => error.code)).toContain('missing-required');
        expect(result.root?.props.children).toHaveLength(1);
    });
});

/**
 * Every card's positional arguments. This order is the wire format of replies
 * already stored in threads and of the agent backend's prompt: a schema may
 * gain an optional field at the end, and nothing else. If this test fails
 * because an existing position moved, the schema change is the bug.
 */
describe('OpenUI card argument order', () => {
    const order = Object.fromEntries(
        openUiCards.map((card) => [card.name, Object.keys((card.props as { shape: Record<string, unknown> }).shape)]),
    );

    it('is pinned', () => {
        expect(order).toEqual({
            TokenCard: ['coingecko_id', 'chain_id', 'address', 'symbol'],
            PriceChart: ['ticker', 'id', 'title', 'range'],
            PerpsCard: ['coin'],
            PredictionEvent: ['platform', 'id', 'multi'],
            PredictionTrader: ['platform', 'address'],
            ArticleCard: ['id'],
            WalletCard: ['address'],
            TransactionCard: ['chain_id', 'hash'],
            SocialPost: ['source', 'id', 'author', 'text', 'media', 'createdAt', 'stats'],
            SocialProfile: [
                'source',
                'handle',
                'displayName',
                'id',
                'avatar',
                'bio',
                'followerCount',
                'followingCount',
                'verified',
            ],
            SocialChannel: ['source', 'id', 'name', 'image', 'description', 'followerCount'],
            SandboxPreview: ['url', 'kind', 'title'],
            ImageGallery: ['images', 'title'],
            DataChart: ['kind', 'labels', 'series', 'title', 'unit'],
            KnowledgeCard: ['title', 'subtitle', 'image', 'facts', 'source'],
            EntityList: ['items', 'title', 'ranked'],
            PostDraft: ['text', 'platform', 'title'],
        });
    });
});

describe('OpenUiBlock', () => {
    // Stands in for the real cards, which fetch: one marker per card that reaches `ClientToolCard`.
    const renderClientTool = (name: string, payload: Record<string, unknown>): ReactNode =>
        createElement('i', { 'data-card': name, 'data-payload': JSON.stringify(payload) });

    function render(
        program: string,
        options: { streaming?: boolean; preceding?: readonly string[]; cards?: boolean } = {},
    ): string {
        return renderToStaticMarkup(
            createElement(
                RenderClientToolContext.Provider,
                { value: renderClientTool },
                createElement(OpenUiBlock, {
                    program,
                    streaming: options.streaming ?? false,
                    precedingPrograms: options.preceding ?? [],
                    cards: options.cards,
                }),
            ),
        );
    }

    const cards = (html: string) => html.match(/data-card=/g)?.length ?? 0;
    const tokens = (names: readonly string[]) =>
        `root = Box([${names.join(', ')}])\n${names.map((name) => `${name} = TokenCard("${name}")`).join('\n')}`;

    it('mounts a card with the payload the program wrote', () => {
        const html = render('root = Box([c])\nc = PriceChart("ETH", "ethereum", null, "7d")');
        expect(html).toContain('data-card="@firefly/price-chart"');
        expect(html).toContain('&quot;range&quot;:&quot;7d&quot;');
        expect(html).not.toContain('title');
    });

    it('shows at most four cards of one program', () => {
        expect(cards(render(tokens(['a', 'b', 'c', 'd', 'e', 'f'])))).toBe(4);
    });

    it('counts the cards in every tab, shown or not, against the cap', () => {
        const program =
            'root = Box([t])\nt = Tabs([x, y])\nx = TabItem("One", [a, b, c])\ny = TabItem("Two", [d, e, f])\n' +
            ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => `${name} = TokenCard("${name}")`).join('\n');
        expect(cards(render(program))).toBe(4);
    });

    it("counts the cards of the reply's earlier programs against the cap", () => {
        expect(cards(render(tokens(['d', 'e', 'f']), { preceding: [tokens(['a', 'b', 'c'])] }))).toBe(1);
        expect(cards(render(tokens(['e']), { preceding: [tokens(['a', 'b']), tokens(['c', 'd'])] }))).toBe(0);
    });

    it('draws nothing for a program whose cards are all past the cap', () => {
        const full = [tokens(['a', 'b']), tokens(['c', 'd'])];
        expect(render(tokens(['e']), { preceding: full })).toBe('');
        expect(
            render('root = Box([r])\nr = Row([e, f])\ne = TokenCard("e")\nf = TokenCard("f")', { preceding: full }),
        ).toBe('');
        // A layout node beside the hidden card keeps the block.
        expect(render('root = Box([t, e])\nt = Title("Solana")\ne = TokenCard("e")', { preceding: full })).toContain(
            'Solana',
        );
    });

    it('draws the layout around a card but not the card when cards are off', () => {
        const html = render(
            'root = Box([t, pair])\nt = Title("Prices")\npair = Row([btc, cap])\nbtc = TokenCard("bitcoin")\ncap = Caption("cap")',
            {
                cards: false,
            },
        );
        expect(cards(html)).toBe(0);
        expect(html).toContain('Prices');
        expect(html).toContain('cap');
    });

    it('holds a card back while its program streams', () => {
        const html = render('root = Box([c])\nc = TokenCard("ethere', { streaming: true });
        expect(cards(html)).toBe(0);
        expect(html).toContain('animate-pulse');
    });

    it('still draws layout nodes as they stream', () => {
        expect(render('root = Box([t])\nt = Title("70 天', { streaming: true })).toContain('70 天');
    });

    it('draws a card of stats, a badge and a progress bar', () => {
        const html = render(
            [
                'root = Box([card])',
                'card = Card([name, stats, mood, share])',
                'name = Title("Bitcoin", "md")',
                'stats = Stats([cap, volume])',
                'cap = Stat("Market cap", "$1.29T")',
                'volume = Stat("24h volume", "$31.2B", "+2.8%", "up")',
                'mood = Badge("Bearish", "danger")',
                'share = Progress(59.2, "Dominance")',
            ].join('\n'),
        );
        expect(html).toContain('data-openui-card');
        expect(html).toContain('$1.29T');
        expect(html).toMatch(/text-success[^>]*>\+2\.8%/);
        expect(html).toMatch(/text-danger[^>]*>Bearish/);
        expect(html).toContain('59.2%');
        expect(html).toContain('width:59.2%');
    });

    it('does not print a trend word or the value again as a change', () => {
        const html = render(
            'root = Box([s])\ns = Stats([a, b, c])\na = Stat("24h", "+0.5%", "up")\nb = Stat("7d", "-27.7%", "-27.7%", "down")\nc = Stat("Price", "$64,103", "+1.2%", "up")',
        );
        expect(html).not.toContain('>up<');
        expect(html.match(/-27\.7%/g)).toHaveLength(1);
        expect(html).toMatch(/text-success[^>]*>\+1\.2%/);
    });

    it('lets a long value or line wrap inside its box', () => {
        const html = render(
            'root = Box([c])\nc = Card([t, s])\nt = Text("0x6982508145454Ce325dDbE47a25d4ec3d2311933")\ns = Stats([p])\np = Stat("Price", "$0.0000038377")',
        );
        expect(html).toMatch(/break-words[^>]*>0x6982508145454Ce325dDbE47a25d4ec3d2311933/);
        expect(html).toMatch(/break-words[^>]*>\$0\.0000038377/);
    });

    it('keeps a progress bar inside its track whatever the value', () => {
        expect(render('root = Box([p])\np = Progress(250, "Over")')).toContain('width:100%');
        expect(render('root = Box([p])\np = Progress(-5, "Under")')).toContain('width:0%');
    });

    it('falls back to neutral colours for a half-streamed enum', () => {
        const html = render(
            'root = Box([b, s])\nb = Badge("Risky", "dang")\ns = Stats([x])\nx = Stat("7d", "-13.5%", "-13.5%", "do")',
        );
        expect(html).toMatch(/text-second[^>]*>Risky/);
        expect(html).not.toContain('text-danger');
    });

    it('does not draw an entity card inside a layout Card, or count it against the cap', () => {
        const nested = 'root = Box([card, a, b, c, d])\ncard = Card([t, x])\nt = Title("x")\nx = TokenCard("x")';
        const html = render(
            `${nested}\n${['a', 'b', 'c', 'd'].map((name) => `${name} = TokenCard("${name}")`).join('\n')}`,
        );
        expect(cards(html)).toBe(4);
        expect(html).not.toContain('&quot;x&quot;');
    });

    it('stops drawing containers nested past the depth limit through references', () => {
        const program = [
            'root = Box([a])',
            'a = Row([b])',
            'b = Row([c])',
            'c = Row([d])',
            'd = Row([e])',
            'e = Row([t])',
            't = Title("deep")',
        ].join('\n');
        expect(render(program)).not.toContain('deep');
        expect(render('root = Box([a])\na = Row([b])\nb = Col([t])\nt = Title("ok")')).toContain('ok');
    });
});
