import type { RequestFireflyApi } from '#/app/fireflyApi.js';

/** Image url + letter fallback pair used across the event UI. */
export interface Avatar {
    url: string;
    fallback: string;
}

export interface AccountConnectionProfile {
    nickname: string | null;
    avatar: Avatar;
}

interface FireflyAccountConnectionItem {
    connected?: boolean;
    uid?: string;
    displayName?: string | null;
    avatar?: string | null;
}

interface AccountConnectionDto {
    account?: FireflyAccountConnectionItem[];
}

function pickConnectedAccount(
    account: FireflyAccountConnectionItem[] | undefined,
): FireflyAccountConnectionItem | undefined {
    if (!account?.length) return undefined;
    return account.find((item) => item.connected && item.uid) ?? account.find((item) => item.connected);
}

function nonEmpty(value: string | null | undefined): string | null {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function mapAccountConnectionToProfile(data: AccountConnectionDto): AccountConnectionProfile {
    const connected = pickConnectedAccount(data.account);
    const nickname = nonEmpty(connected?.displayName);
    const avatarUrl = nonEmpty(connected?.avatar);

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

/** `/v2/accountConnection` readers bound to a campaign's request function. */
export function createAccountConnectionApi(requestFireflyApi: RequestFireflyApi) {
    const fetchAccountConnection = (signal?: AbortSignal) =>
        requestFireflyApi<AccountConnectionDto>('/v2/accountConnection', { method: 'GET', auth: true, signal });

    return {
        async fetchAccountConnectionProfile(signal?: AbortSignal): Promise<AccountConnectionProfile> {
            return mapAccountConnectionToProfile(await fetchAccountConnection(signal));
        },
        async fetchFireflyAccountId(signal?: AbortSignal): Promise<string | undefined> {
            const connected = pickConnectedAccount((await fetchAccountConnection(signal)).account);
            return connected?.uid?.trim() || undefined;
        },
    };
}
