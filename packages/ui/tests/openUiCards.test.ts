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
        expect(openUiCards).toHaveLength(12);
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
        });
    });
});

describe('OpenUiBlock', () => {
    // Stands in for the real cards, which fetch: one marker per card that reaches `ClientToolCard`.
    const renderClientTool = (name: string, payload: Record<string, unknown>): ReactNode =>
        createElement('i', { 'data-card': name, 'data-payload': JSON.stringify(payload) });

    function render(program: string, options: { streaming?: boolean; preceding?: readonly string[] } = {}): string {
        return renderToStaticMarkup(
            createElement(
                RenderClientToolContext.Provider,
                { value: renderClientTool },
                createElement(OpenUiBlock, {
                    program,
                    streaming: options.streaming ?? false,
                    precedingPrograms: options.preceding ?? [],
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

    it("counts the cards of the reply's earlier programs against the cap", () => {
        expect(cards(render(tokens(['d', 'e', 'f']), { preceding: [tokens(['a', 'b', 'c'])] }))).toBe(1);
        expect(cards(render(tokens(['e']), { preceding: [tokens(['a', 'b']), tokens(['c', 'd'])] }))).toBe(0);
    });

    it('holds a card back while its program streams', () => {
        const html = render('root = Box([c])\nc = TokenCard("ethere', { streaming: true });
        expect(cards(html)).toBe(0);
        expect(html).toContain('animate-pulse');
    });

    it('still draws layout nodes as they stream', () => {
        expect(render('root = Box([t])\nt = Title("70 天', { streaming: true })).toContain('70 天');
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
