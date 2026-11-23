import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { clientToolLabel } from '@dimensiondev/ui/userClientTools';
import { getUserMessageContent, userMessageElementId } from '@dimensiondev/ui/userMessageText';

export { userMessageElementId };

/** Jump nav needs several questions — a handful of short turns can still fit on one screen. */
export const MIN_USER_TURNS_FOR_QUICK_NAV = 5;

export function shouldShowQuickNav(userTurnCount: number, contentHeight: number, viewportHeight: number): boolean {
    return userTurnCount >= MIN_USER_TURNS_FOR_QUICK_NAV && contentHeight > viewportHeight;
}

export interface UserTurn {
    id: string;
    text: string;
}

export function getUserTurns(messages: readonly ChatMessage[]): UserTurn[] {
    const turns: UserTurn[] = [];
    for (const message of messages) {
        if (message.role !== 'user') continue;
        const content = getUserMessageContent(message);
        const text = content.text.replace(/\s+/g, ' ').trim();
        if (text) {
            turns.push({ id: message.id, text });
            continue;
        }
        if (content.invocation) {
            turns.push({ id: message.id, text: clientToolLabel(content.invocation).replace(/\s+/g, ' ').trim() });
            continue;
        }
        if (content.quote) {
            turns.push({ id: message.id, text: content.quote.replace(/\s+/g, ' ').trim() });
            continue;
        }
        const attachmentLabel = attachmentTurnLabel(message);
        if (attachmentLabel) turns.push({ id: message.id, text: attachmentLabel });
    }

    return turns;
}

function attachmentTurnLabel(message: ChatMessage): string | null {
    const file = message.parts.find((part) => part.type === 'file');
    if (file?.type !== 'file') return null;
    return file.filename || (file.mediaType.startsWith('image/') ? 'Image' : 'File');
}

/**
 * Last section whose top has crossed the scroll-spy marker. A question and its
 * following assistant reply share an index: while the next question is still
 * below the marker, the current pair stays active.
 *
 * `atBottom` forces the final turn: once the thread is scrolled to the end there
 * is nothing further to reach, so a short last answer must not leave an earlier
 * turn highlighted (which read as the tick "jumping back" after a reply landed).
 */
export function resolveActiveTurnIndex(sectionTops: readonly number[], markerY: number, atBottom = false): number {
    if (atBottom && sectionTops.length > 0) return sectionTops.length - 1;
    let active = 0;
    for (let i = 0; i < sectionTops.length; i += 1) {
        if (sectionTops[i] <= markerY) active = i;
    }

    return active;
}
