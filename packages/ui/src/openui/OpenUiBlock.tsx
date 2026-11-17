'use client';

import { memo, useMemo } from 'react';

import { MAX_OPENUI_CARDS_PER_REPLY, OpenUiCardBudgetContext, openUiCardKey } from '#/openui/cardBudget.js';
import { openUiCards } from '#/openui/cards.js';
import { fireflyOpenUiLibrary } from '#/openui/library.js';
import { createParser, Renderer } from '#/openui/reactLang.js';
import { SilentErrorBoundary } from '#/SilentErrorBoundary.js';

export interface OpenUiBlockProps {
    program: string;
    /** True while the program is still arriving. */
    streaming: boolean;
    /** The reply's earlier programs: their cards count against the reply's cap. */
    precedingPrograms: readonly string[];
}

// Parse errors go back to the model in OpenUI's own chat shell. Here a bad
// statement only drops its node, so there is nobody to report it to.
function ignoreErrors() {}

const parser = createParser(fireflyOpenUiLibrary.toJSONSchema());
const TOOL_BY_COMPONENT = new Map(openUiCards.map((card) => [card.name, card.toolName]));

interface ElementLike {
    readonly type?: unknown;
    readonly typeName?: unknown;
    readonly props?: unknown;
}

/** The key of every card under `node`, in document order. */
function collectCardKeys(node: unknown, keys: string[]): void {
    if (Array.isArray(node)) {
        for (const child of node) collectCardKeys(child, keys);

        return;
    }
    if (node === null || typeof node !== 'object') return;
    const element = node as ElementLike;
    if (element.type !== 'element' || typeof element.typeName !== 'string') return;
    const props = (element.props ?? {}) as Record<string, unknown>;
    const toolName = TOOL_BY_COMPONENT.get(element.typeName);
    if (toolName) {
        keys.push(openUiCardKey(toolName, props));
        return;
    }
    // An entity card under a layout `Card` is not drawn, so it does not use up the budget.
    if (element.typeName !== 'Card') collectCardKeys(props.children, keys);
}

function cardKeysOf(program: string): string[] {
    const keys: string[] = [];
    try {
        collectCardKeys(parser.parse(program).root, keys);
    } catch {
        // A program the parser cannot read draws no cards.
    }

    return keys;
}

/**
 * One OpenUI program, rendered with Firefly's component library. Loaded on
 * demand (see `OpenUiReply`): it brings the OpenUI runtime with it.
 */
export const OpenUiBlock = memo(function OpenUiBlock({ program, streaming, precedingPrograms }: OpenUiBlockProps) {
    // The model is told to show at most four cards in a reply. A reply steered
    // by third-party text (a post, a bio) could list dozens, each one a fetch.
    const budget = useMemo(() => {
        if (streaming) return null;
        const used = precedingPrograms.reduce((count, earlier) => count + cardKeysOf(earlier).length, 0);
        return new Set(cardKeysOf(program).slice(0, Math.max(0, MAX_OPENUI_CARDS_PER_REPLY - used)));
    }, [program, streaming, precedingPrograms]);

    return (
        <SilentErrorBoundary>
            <OpenUiCardBudgetContext.Provider value={budget}>
                {/* The same reading settings `Markdown` applies to prose. */}
                <div
                    style={{
                        fontFamily: 'var(--chat-response-font, inherit)',
                        fontSize: 'var(--chat-transcript-size, 16px)',
                    }}
                >
                    <Renderer
                        library={fireflyOpenUiLibrary}
                        response={program}
                        isStreaming={streaming}
                        onError={ignoreErrors}
                    />
                </div>
            </OpenUiCardBudgetContext.Provider>
        </SilentErrorBoundary>
    );
});
