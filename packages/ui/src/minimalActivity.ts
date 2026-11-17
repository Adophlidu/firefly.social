import { type ChatMessage, type ChatMessagePart, hasVisibleText } from '#/chatToolTypes.js';
import { isQuestionInputPart } from '#/resolveInputAnswer.js';
import { buildTurnTimeline, type FeaturedToolPart, featuredToolPart, type TimelinePart } from '#/turnTimeline.js';

/** What the minimal activity display shows while a turn works and nothing is in its window: a breathing dot, or a spinner. */
export type MinimalActivity = 'thinking' | 'tool';

function isRunningTool(part: ChatMessagePart): boolean {
    return (
        part.type === 'dynamic-tool' &&
        !isQuestionInputPart(part) &&
        (part.state === 'input-streaming' || part.state === 'input-available')
    );
}

/**
 * Parts the minimal display keeps: the reply text, files, authorization cards, and the
 * tool calls that wait on the user (questions, approvals). Reasoning and other tool calls go.
 */
export function isMinimalVisiblePart(part: ChatMessagePart): boolean {
    if (part.type === 'reasoning') return false;
    if (part.type === 'dynamic-tool') return isQuestionInputPart(part) || part.state === 'approval-requested';
    return true;
}

/** The message without the parts {@link isMinimalVisiblePart} drops; the same object when nothing is dropped. */
export function projectMinimalMessage<T extends ChatMessage>(message: T): T {
    const parts = message.parts.filter(isMinimalVisiblePart);
    return parts.length === message.parts.length ? message : { ...message, parts };
}

function isMeaningfulPart(part: ChatMessagePart): boolean {
    switch (part.type) {
        case 'text':
        case 'reasoning':
            return hasVisibleText(part.text);
        case 'dynamic-tool':
        case 'authorization':
            return true;
        default:
            return false;
    }
}

/**
 * What a streaming assistant message is doing, for the minimal display. `null` while the reply
 * text streams or a question, approval or authorization card waits on the user.
 */
export function resolveMinimalActivity(message: ChatMessage): MinimalActivity | null {
    let last: ChatMessagePart | undefined;
    for (let index = message.parts.length - 1; index >= 0; index -= 1) {
        const part = message.parts[index]!;
        if (!isMeaningfulPart(part)) continue;
        last = part;
        break;
    }
    if (!last) return 'thinking';
    if (last.type === 'text' && last.state === 'streaming') return null;
    if (message.parts.some(isRunningTool)) return 'tool';

    switch (last.type) {
        case 'reasoning':
            return 'thinking';
        case 'text':
            // A settled step's text: the next step has not started yet.
            return null;
        case 'dynamic-tool':
            if (isQuestionInputPart(last) || last.state === 'approval-requested') return null;
            return 'thinking';
        case 'authorization':
            return last.state === 'required' ? null : 'thinking';
        default:
            return 'thinking';
    }
}

/**
 * The tool call or reasoning the minimal display rolls through its one-line window: the newest
 * call of a run that is still open. `undefined` once the run closes, so a finished run leaves no trace.
 */
export function minimalWindowPart(message: ChatMessage): FeaturedToolPart | undefined {
    const live: TimelinePart[] = [];
    for (const node of buildTurnTimeline(message)) {
        if (node.type === 'worked' || !node.live) continue;
        if (node.type === 'group') live.push(...node.group.parts);
        else live.push(node);
    }
    return featuredToolPart(live);
}
