import type { EveMessage } from 'eve/client';

/** Jump nav needs several questions — a handful of short turns can still fit on one screen. */
export const MIN_USER_TURNS_FOR_QUICK_NAV = 5;

/** Collapsed ticks match questions 1:1 until this many, then represent scroll position. */
export const MAX_QUICK_NAV_TICKS = 10;

export function getQuickNavTickCount(turnCount: number): number {
    if (turnCount <= 0) return 0;
    return Math.min(turnCount, MAX_QUICK_NAV_TICKS);
}

/** Maps the active question onto the collapsed tick rail (1:1 below the cap, percentage after). */
export function resolveQuickNavTickIndex(activeIndex: number, turnCount: number): number {
    const tickCount = getQuickNavTickCount(turnCount);
    if (tickCount <= 1) return 0;
    const clampedActive = Math.min(Math.max(activeIndex, 0), turnCount - 1);
    if (turnCount <= MAX_QUICK_NAV_TICKS) return clampedActive;
    return Math.round((clampedActive / (turnCount - 1)) * (tickCount - 1));
}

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
