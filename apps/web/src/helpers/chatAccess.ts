import { CHAT_WHITELIST_UID_SET } from '#/constants/chatWhitelist.js';
import type { FireflyConnection, GetAllConnectionsResponse } from '#/providers/types/Firefly.js';

/** UIDs that redeemed an invite code. */
export const CHAT_WHITELIST_REDIS_KEY = 'chat:whitelist';

/** UIDs that accepted a retired invite link; they keep their access. */
export const CHAT_INVITES_REDIS_KEY = 'chat:invites';

export const CHAT_WAITLIST_REDIS_KEY = 'chat:waitlist';

export const CHAT_INVITE_CODE_MAX_LENGTH = 64;

export interface ChatWhitelistEntry {
    code: string;
    redeemedAt: number;
}

export interface ChatWaitlistSocials {
    farcaster: Array<{ fid: number; username: string }>;
    twitter: Array<{ id: string; handle: string }>;
    lens: Array<{ id: string; handle: string }>;
    bsky: Array<{ id: string; name: string }>;
}

export interface ChatWaitlistEntry {
    appliedAt: number;
    socials: ChatWaitlistSocials;
}

export function isHardcodedChatWhitelisted(uid: string | undefined): uid is string {
    return !!uid && CHAT_WHITELIST_UID_SET.has(uid);
}

/** Codes are case-sensitive; only surrounding whitespace is dropped. */
export function normalizeChatInviteCode(code: string) {
    return code.trim();
}

/** The Firefly account UID from a `/v1/accountConnection` response. */
export function resolveFireflyAccountUid(accounts: FireflyConnection[] | undefined) {
    return accounts?.find((x) => x.connected && x.uid)?.uid;
}

export function resolveChatWaitlistSocials(connections: GetAllConnectionsResponse['data']): ChatWaitlistSocials {
    return {
        farcaster: connections?.farcaster?.connected?.map((x) => ({ fid: x.fid, username: x.username })) ?? [],
        twitter: connections?.twitter?.connected?.map((x) => ({ id: x.id, handle: x.handle })) ?? [],
        lens:
            connections?.lens?.connected?.flatMap((x) => x.lens.map((y) => ({ id: y.id, handle: y.fullHandle }))) ?? [],
        bsky: connections?.bsky?.connected?.map((x) => ({ id: x.id, name: x.name })) ?? [],
    };
}
