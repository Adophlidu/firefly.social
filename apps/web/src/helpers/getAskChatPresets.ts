import { t } from '@lingui/core/macro';

/** The kind of entity an "Ask Firefly AI" entry stands for. */
export type AskChatKind =
    | 'post'
    | 'profile'
    | 'channel'
    | 'token'
    | 'wallet'
    | 'predictionEvent'
    | 'predictionTrader'
    | 'article'
    | 'perps';

/**
 * What the docked Firefly AI window can offer questions about: an "Ask Firefly AI" entity, the
 * signed-in user's own Firefly profile (no card: the assistant knows their account).
 */
export type ChatPageContextKind = AskChatKind | 'ownProfile';

/**
 * The preset questions for an entity kind, in the active locale. Shared by the detail pages'
 * "Ask Firefly AI" menu and the docked window's blank-chat starter prompts.
 */
export function getAskChatPresets(kind: ChatPageContextKind): string[] {
    switch (kind) {
        case 'post':
            return [t`Summarize this post`, t`Explain the context behind this post`, t`Assess the claims and risks`];
        case 'profile':
            return [t`Who is this?`, t`What have they been focused on lately?`, t`Show their on-chain activity`];
        case 'channel':
            return [
                t`What is this channel about?`,
                t`What are the recent hot topics here?`,
                t`Who are the notable members?`,
            ];
        case 'token':
            return [t`What is this token?`, t`What is driving its price lately?`, t`What are the risks?`];
        case 'wallet':
            return [
                t`Who owns this wallet?`,
                t`What has this wallet been doing on-chain lately?`,
                t`What does it hold?`,
            ];
        case 'predictionEvent':
            return [t`Explain this market`, t`What could move the odds?`, t`What is the latest news on this?`];
        case 'predictionTrader':
            return [t`Who is this trader?`, t`How have they been trading lately?`, t`What are their open positions?`];
        case 'article':
            return [t`Summarize this article`, t`What are the key takeaways?`, t`Assess the claims and risks`];
        case 'perps':
            return [
                t`Give me an overview of this market`,
                t`What do funding and open interest say?`,
                t`Are traders leaning long or short?`,
            ];
        case 'ownProfile':
            return [t`Analyze my portfolio`, t`What changed in my assets this week?`, t`Review my recent trades`];
    }
}

/**
 * The heading above the page's starter prompts: "Ask about BTC" when the entity has a short name
 * (`subject`), "Ask about this token" otherwise.
 */
export function getAskChatHeading(kind: ChatPageContextKind, subject?: string): string {
    if (subject) return t`Ask about ${subject}`;
    switch (kind) {
        case 'post':
            return t`Ask about this post`;
        case 'profile':
            return t`Ask about this profile`;
        case 'channel':
            return t`Ask about this channel`;
        case 'token':
            return t`Ask about this token`;
        case 'wallet':
            return t`Ask about this wallet`;
        case 'predictionEvent':
            return t`Ask about this market`;
        case 'predictionTrader':
            return t`Ask about this trader`;
        case 'article':
            return t`Ask about this article`;
        case 'perps':
            return t`Ask about this market`;
        case 'ownProfile':
            return t`Ask about your portfolio`;
    }
}
