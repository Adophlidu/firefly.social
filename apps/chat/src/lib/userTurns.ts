import type { EveMessage } from 'eve/client';

/** Jump nav needs several questions — a handful of short turns can still fit on one screen. */
export const MIN_USER_TURNS_FOR_QUICK_NAV = 5;

export function shouldShowQuickNav(userTurnCount: number, contentHeight: number, viewportHeight: number): boolean {
    return userTurnCount >= MIN_USER_TURNS_FOR_QUICK_NAV && contentHeight > viewportHeight;
}

export interface UserTurn {
    id: string;
    text: string;
}

export function getMessageText(message: EveMessage): string {
    return message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .join('\n');
}

export function userMessageElementId(messageId: string): string {
    return `user-message-${messageId}`;
}

export function getUserTurns(messages: readonly EveMessage[]): UserTurn[] {
    const turns: UserTurn[] = [];
    for (const message of messages) {
        if (message.role !== 'user') continue;
        const text = getMessageText(message).replace(/\s+/g, ' ').trim();
        if (!text) continue;
        turns.push({ id: message.id, text });
    }

    return turns;
}

/**
 * Last section whose top has crossed the scroll-spy marker. A question and its
 * following assistant reply share an index: while the next question is still
 * below the marker, the current pair stays active.
 */
export function resolveActiveTurnIndex(sectionTops: readonly number[], markerY: number): number {
    let active = 0;
    for (let i = 0; i < sectionTops.length; i += 1) {
        if (sectionTops[i] <= markerY) active = i;
    }

    return active;
}
