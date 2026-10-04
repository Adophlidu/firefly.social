import { CHAT_WHITELIST_UID_SET } from '#/constants/chatWhitelist.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';

export const CHAT_INVITES_REDIS_KEY = 'chat:invites';

export const CHAT_INVITE_QUERY_PARAM = 'invite';

export const FIREFLY_UID_PATTERN = /^\d{1,20}$/;

export interface ChatInvite {
    inviterUid: string;
    inviteeFid?: string;
    createdAt: number;
}

/** Only the hard-coded whitelist may invite; invitees cannot pass access on. */
export function canInviteToChat(uid: string | undefined): uid is string {
    return !!uid && CHAT_WHITELIST_UID_SET.has(uid);
}

export function getChatInvitePath(inviterUid: string) {
    return `/chat?${CHAT_INVITE_QUERY_PARAM}=${encodeURIComponent(inviterUid)}`;
}

/** The Firefly account UID from a `/v1/accountConnection` response. */
export function resolveFireflyAccountUid(accounts: FireflyConnection[] | undefined) {
    return accounts?.find((x) => x.connected && x.uid)?.uid;
}
