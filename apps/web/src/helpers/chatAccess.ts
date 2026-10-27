import type { FireflyConnection, GetAllConnectionsResponse } from '#/providers/types/Firefly.js';

export const CHAT_WAITLIST_REDIS_KEY = 'chat:waitlist';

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
