import { requestFireflyApi } from '#/helpers/fireflyApi.js';

/** Image url + letter fallback pair used across the event UI. */
export interface Avatar {
    url: string;
    fallback: string;
}

export interface FireflyAccountConnectionItem {
    connected?: boolean;
    uid?: string;
    displayName?: string | null;
    avatar?: string | null;
}

export interface AccountConnectionDto {
    account?: FireflyAccountConnectionItem[];
}

export interface AccountConnectionProfile {
    nickname: string | null;
    avatar: Avatar;
}

function pickConnectedAccount(
    account: FireflyAccountConnectionItem[] | undefined,
): FireflyAccountConnectionItem | undefined {
    if (!account?.length) return undefined;
    return account.find((item) => item.connected && item.uid) ?? account.find((item) => item.connected);
}

export function mapAccountConnectionToProfile(data: AccountConnectionDto): AccountConnectionProfile {
    const connected = pickConnectedAccount(data.account);
    const nicknameRaw = connected?.displayName;
    const nickname = typeof nicknameRaw === 'string' && nicknameRaw.trim().length > 0 ? nicknameRaw.trim() : null;

    const avatarUrlRaw = connected?.avatar;
    const avatarUrl = typeof avatarUrlRaw === 'string' && avatarUrlRaw.trim().length > 0 ? avatarUrlRaw.trim() : null;

    const fallbackSource = nickname ?? connected?.uid ?? '';
    const fallback = fallbackSource.charAt(0).toUpperCase() || (connected?.uid?.charAt(0).toUpperCase() ?? '?');

    return {
        nickname,
        avatar: {
            url: avatarUrl ?? '',
            fallback,
        },
    };
}

export async function fetchAccountConnectionProfile(signal?: AbortSignal): Promise<AccountConnectionProfile> {
    const data = await requestFireflyApi<AccountConnectionDto>('/v1/accountConnection', {
        method: 'GET',
        auth: true,
        signal,
    });
    return mapAccountConnectionToProfile(data);
}

export async function fetchFireflyAccountId(signal?: AbortSignal): Promise<string | undefined> {
    const data = await requestFireflyApi<AccountConnectionDto>('/v1/accountConnection', {
        method: 'GET',
        auth: true,
        signal,
    });
    const connected = pickConnectedAccount(data.account);
    const uid = connected?.uid?.trim();
    return uid || undefined;
}
