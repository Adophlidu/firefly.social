import { type ClientToolInvocation, clientToolLabel } from '@dimensiondev/ui/userClientTools';

import { type ChatPageContextKind, getAskChatHeading, getAskChatPresets } from '#/helpers/getAskChatPresets.js';

/**
 * Kinds whose card has no name of its own: an id or a slug only, or (a post) a label that names
 * the author and quotes the text, which would read as a question about the person.
 */
const KINDS_WITHOUT_READABLE_LABEL: ReadonlySet<ChatPageContextKind> = new Set(['post', 'article', 'predictionEvent']);

/** A longer label (a post's text, a wallet address) does not fit the heading. */
const MAX_SUBJECT_LENGTH = 24;

interface ChatPageContextPayload {
    kind: ChatPageContextKind;
    /** Names the entity when its card has a short name: "Ask about BTC", else "Ask about this post". */
    heading: string;
    /** The card a picked question is sent with; absent when the questions stand on their own. */
    tool?: ClientToolInvocation;
    prompts: string[];
}

/** Host → chat frame: the page's entity for the docked window's blank-chat starter prompts. */
interface ChatPageContextMessage {
    source: 'firefly-web';
    type: 'page-context';
    context: ChatPageContextPayload | null;
}

/** The entity's name for the heading, when its card has one short enough. */
function getSubject(kind: ChatPageContextKind, tool: ClientToolInvocation | undefined) {
    if (!tool || KINDS_WITHOUT_READABLE_LABEL.has(kind)) return;
    const label = clientToolLabel(tool);
    // A builder-deployed perps market is `dex:COIN`; the page shows the coin alone.
    const name = (kind === 'perps' ? (label.split(':').pop() ?? label) : label).replace(/\s+/g, ' ').trim();
    return name && name.length <= MAX_SUBJECT_LENGTH ? name : undefined;
}

/**
 * The `page-context` message for the page's registered entity (see `useChatPageContextStore`).
 * A card that fails to build sends no context rather than a broken one.
 */
export function buildChatPageContextMessage(
    context: { kind: ChatPageContextKind; getTool?: () => ClientToolInvocation } | null,
): ChatPageContextMessage {
    if (!context) return { source: 'firefly-web', type: 'page-context', context: null };
    let tool: ClientToolInvocation | undefined;
    try {
        tool = context.getTool?.();
    } catch {
        return { source: 'firefly-web', type: 'page-context', context: null };
    }

    return {
        source: 'firefly-web',
        type: 'page-context',
        context: {
            kind: context.kind,
            heading: getAskChatHeading(context.kind, getSubject(context.kind, tool)),
            ...(tool ? { tool } : null),
            prompts: getAskChatPresets(context.kind),
        },
    };
}

/** The starter prompt index a `page-prompt-selected` message names, if it is a valid one. */
export function toChatPagePromptIndex(index: unknown): number | null {
    return typeof index === 'number' && Number.isInteger(index) && index >= 0 ? index : null;
}
