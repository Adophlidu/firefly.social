'use client';

import articleCard from '@dimensiondev/ai-client-tools/schemas/article-card.json' with { type: 'json' };
import dataChart from '@dimensiondev/ai-client-tools/schemas/data-chart.json' with { type: 'json' };
import entityList from '@dimensiondev/ai-client-tools/schemas/entity-list.json' with { type: 'json' };
import imageGallery from '@dimensiondev/ai-client-tools/schemas/image-gallery.json' with { type: 'json' };
import knowledgeCard from '@dimensiondev/ai-client-tools/schemas/knowledge-card.json' with { type: 'json' };
import perpsCard from '@dimensiondev/ai-client-tools/schemas/perps-card.json' with { type: 'json' };
import postDraft from '@dimensiondev/ai-client-tools/schemas/post-draft.json' with { type: 'json' };
import predictionEvent from '@dimensiondev/ai-client-tools/schemas/prediction-event.json' with { type: 'json' };
import predictionTrader from '@dimensiondev/ai-client-tools/schemas/prediction-trader.json' with { type: 'json' };
import priceChart from '@dimensiondev/ai-client-tools/schemas/price-chart.json' with { type: 'json' };
import sandboxPreview from '@dimensiondev/ai-client-tools/schemas/sandbox-preview.json' with { type: 'json' };
import socialChannel from '@dimensiondev/ai-client-tools/schemas/social-channel.json' with { type: 'json' };
import socialPost from '@dimensiondev/ai-client-tools/schemas/social-post.json' with { type: 'json' };
import socialProfile from '@dimensiondev/ai-client-tools/schemas/social-profile.json' with { type: 'json' };
import tokenCard from '@dimensiondev/ai-client-tools/schemas/token-card.json' with { type: 'json' };
import transactionCard from '@dimensiondev/ai-client-tools/schemas/transaction-card.json' with { type: 'json' };
import walletCard from '@dimensiondev/ai-client-tools/schemas/wallet-card.json' with { type: 'json' };
import { useContext } from 'react';
import { z } from 'zod/v4';

import { ClientToolCard } from '#/ClientToolCard.js';
import { InsideLayoutCardContext, OpenUiCardBudgetContext, openUiCardKey, withoutNulls } from '#/openui/cardBudget.js';
import { defineComponent, useIsStreaming } from '#/openui/reactLang.js';

/**
 * The domain cards as OpenUI components. Each one is generated from the same
 * `@dimensiondev/ai-client-tools` schema the markdown format validates
 * against, and renders through the same `ClientToolCard`, so a card looks and
 * behaves the same in both formats and a schema change reaches both.
 */

interface JsonSchemaProperty {
    readonly type?: string;
    readonly enum?: readonly string[];
    readonly required?: readonly string[];
    readonly properties?: Readonly<Record<string, JsonSchemaProperty>>;
    readonly items?: JsonSchemaProperty;
}

interface CardSchema {
    readonly name: string;
    readonly schema: JsonSchemaProperty;
}

/**
 * Fields the model does not write in OpenUI Lang: `schemaVersion` has one
 * value, and `ref` is a hint the markdown format uses to pair a comment with
 * a tool call.
 */
const OMITTED_FIELDS = new Set(['schemaVersion', 'ref']);

/** `@firefly/price-chart` → `PriceChart`: component names are identifiers in OpenUI Lang. */
export function openUiCardName(toolName: string): string {
    return toolName
        .replace(/^@firefly\//, '')
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');
}

function toZod(property: JsonSchemaProperty): z.ZodType {
    if (property.enum) return z.enum(property.enum as [string, ...string[]]);

    switch (property.type) {
        case 'integer':
        case 'number':
            return z.number();
        case 'boolean':
            return z.boolean();
        case 'array':
            return z.array(property.items ? toZod(property.items) : z.unknown());
        case 'object':
            return toZodObject(property);
        default:
            return z.string();
    }
}

/**
 * Arguments are positional in OpenUI Lang and only trailing ones can be left
 * out, so required fields come first, each group in schema order.
 *
 * That makes the order part of the wire format: replies already stored in a
 * thread are positional programs, and the agent backend writes them from the
 * same order. A schema may only gain an optional field, added after the
 * existing ones. `tests/openUiCards.test.ts` pins every card's order.
 */
function toZodObject(schema: JsonSchemaProperty): z.ZodObject {
    const required = new Set(schema.required ?? []);
    const names = Object.keys(schema.properties ?? {}).filter((name) => !OMITTED_FIELDS.has(name));
    const ordered = [...names.filter((name) => required.has(name)), ...names.filter((name) => !required.has(name))];
    const shape: Record<string, z.ZodType> = {};
    for (const name of ordered) {
        const property = schema.properties?.[name];
        if (!property) continue;
        shape[name] = required.has(name) ? toZod(property) : toZod(property).optional();
    }

    return z.object(shape);
}

function OpenUiCard({ tool, props }: { tool: CardSchema; props: Record<string, unknown> }) {
    const streaming = useIsStreaming();
    const budget = useContext(OpenUiCardBudgetContext);
    const insideLayoutCard = useContext(InsideLayoutCardContext);
    const payload = withoutNulls(props) as Record<string, unknown>;

    // While the program streams, an argument can be half-written: `TokenCard("ethere`
    // would mount the card and fetch a token that does not exist, once per chunk.
    // The markdown format also holds a card back until its comment has closed.
    if (insideLayoutCard) return null;
    if (streaming) return <div data-openui-card className="bg-bg h-24 w-full animate-pulse rounded-2xl" />;
    if (budget && !budget.has(openUiCardKey(tool.name, payload))) return null;

    return (
        // Inside a block a card fills the width it is given instead of the markdown format's
        // `max-w-md`: a card on its own lines up with the cards of a Row below it, and the
        // cards of one Row stretch to the same height. Every card's root is its surface.
        <div data-openui-card className="flex w-full min-w-0 flex-col [&>*]:w-full [&>*]:max-w-none [&>*]:flex-1">
            <ClientToolCard name={tool.name} payload={payload} />
        </div>
    );
}

function defineCard(tool: CardSchema, description: string) {
    const component = defineComponent({
        name: openUiCardName(tool.name),
        description,
        props: toZodObject(tool.schema),
        component: ({ props }) => <OpenUiCard tool={tool} props={props} />,
    });
    return Object.assign(component, { toolName: tool.name });
}

// One line each: what the card shows. The agent backend adds, from the same
// schemas, what every argument means and which tool result it is copied from.
export const openUiCards = [
    defineCard(tokenCard, 'Token stat card: logo, name, price, 24h change, market cap, volume.'),
    defineCard(priceChart, 'Token price figure: price, change and a sparkline over the chosen range.'),
    defineCard(perpsCard, 'Perpetual market card: price, funding, open interest.'),
    defineCard(predictionEvent, 'Prediction market event card: question, outcomes and odds.'),
    defineCard(predictionTrader, 'Prediction market trader card: profit, volume, rank.'),
    defineCard(articleCard, 'Article card: title, author, cover and excerpt.'),
    defineCard(walletCard, 'Wallet card: address, identity and portfolio value.'),
    defineCard(transactionCard, 'Swap transaction card: tokens, amounts and status.'),
    defineCard(socialPost, 'Social post card: author, text excerpt, first image, time and engagement.'),
    defineCard(socialProfile, 'Social profile card: avatar, name, handle, bio and follower counts.'),
    defineCard(socialChannel, 'Social channel or group card: icon, name, description and follower count.'),
    defineCard(sandboxPreview, 'Preview card for a page or file published from the sandbox.'),
    defineCard(imageGallery, 'Grid of one to eight captioned photos from image search: what something looks like.'),
    defineCard(
        dataChart,
        'Bar or line chart of numbers copied from a tool result: compare categories or show a trend.',
    ),
    defineCard(
        knowledgeCard,
        'Short profile of one company, person, place or project: picture, name, one-line summary and key facts.',
    ),
    defineCard(entityList, 'Compact ranked list of up to ten people, tokens, traders or projects: one row each.'),
    defineCard(
        postDraft,
        'Unsent post the user asked you to write: the text, its character count, Copy and Edit & publish.',
    ),
];
