import { SessionType } from '@dimensiondev/enums';

import { fetchJson } from '#/helpers/fetchJson.js';
import { getJwtExpiresAt } from '#/helpers/getJwtExpiresAt.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';

const LENS_API_URL = 'https://api.lens.xyz/graphql';

interface LensGraphQLErrorPayload {
    message: string;
    extensions?: {
        code?: string;
    };
}

interface LensGraphQLResponse<T> {
    data?: T;
    errors?: LensGraphQLErrorPayload[];
}

class LensGraphQLError extends Error {
    constructor(public readonly errors: LensGraphQLErrorPayload[]) {
        super(errors.map((error) => error.message).join(', '));
        this.name = 'LensGraphQLError';
    }
}

function hasAuthenticationError(response: LensGraphQLResponse<unknown>) {
    return response.errors?.some((error) => error.extensions?.code === 'UNAUTHENTICATED') ?? false;
}

async function executeLensGraphQL<TData, TVariables>(
    operationName: string,
    query: string,
    variables: TVariables,
    accessToken?: string,
    signal?: AbortSignal,
) {
    return fetchJson<LensGraphQLResponse<TData>>(LENS_API_URL, {
        method: 'POST',
        signal,
        headers: accessToken
            ? {
                  'X-Access-Token': accessToken,
              }
            : undefined,
        body: JSON.stringify({ operationName, variables, query }),
    });
}

let refreshPromise: Promise<{ accessToken: string } | null> | null = null;

// Refresh a little before the 10-minute Lens access token expires, so it is still valid when the
// request lands.
const EXPIRY_MARGIN_MS = 60 * 1000;

// The stored token whose refresh last failed. Skipping the pre-request refresh while it is still
// stored keeps a dead session from re-running the refresh (and its Privy re-login) on every query.
let failedRefreshToken: string | null = null;

/**
 * Refresh the stored Lens session. Concurrent callers share one in-flight refresh instead of
 * spending the same refresh token twice.
 */
export async function refreshLensAccessToken() {
    refreshPromise ??= import('#/providers/lens/createLensSessionClient.js')
        .then(({ retryOnAutoRefreshError }) => retryOnAutoRefreshError())
        .finally(() => {
            refreshPromise = null;
        });
    return refreshPromise;
}

/**
 * Lens answers a query sent with an expired access token as if it were anonymous: no
 * `UNAUTHENTICATED` error, just `operations: null` and every viewer flag false. The error-driven
 * refresh in `queryLensGraphQL` never fires for such queries, so refresh the stored token before
 * sending once it is (about to be) expired.
 *
 * Requests made while a refresh is in flight wait for it, so nothing on the refresh path may call
 * `queryLensGraphQL` with the stored session: it would wait on itself. They pass
 * `withSession: false` instead.
 */
async function resolveStoredAccessToken(token: string) {
    const expiresAt = getJwtExpiresAt(token);
    if (!expiresAt || Date.now() < expiresAt - EXPIRY_MARGIN_MS) return token;
    if (token === failedRefreshToken) return token;

    const refreshed = await refreshLensAccessToken();
    if (refreshed) return refreshed.accessToken;

    failedRefreshToken = token;
    return token;
}

export async function queryLensGraphQL<TData, TVariables>(
    operationName: string,
    query: string,
    variables: TVariables,
    signal?: AbortSignal,
    options?: {
        withSession?: boolean;
        accessToken?: string;
        refreshAccessToken?: () => Promise<{ accessToken: string } | null>;
    },
): Promise<TData> {
    const session =
        options?.withSession === false || options?.accessToken ? undefined : getSessionFromStorage(SessionType.Lens);
    const accessToken = options?.accessToken ?? (session ? await resolveStoredAccessToken(session.token) : undefined);
    signal?.throwIfAborted();
    let response = await executeLensGraphQL<TData, TVariables>(operationName, query, variables, accessToken, signal);

    if ((session || options?.refreshAccessToken) && hasAuthenticationError(response)) {
        const refreshed = await (options?.refreshAccessToken?.() ?? refreshLensAccessToken());
        signal?.throwIfAborted();
        if (refreshed) {
            response = await executeLensGraphQL<TData, TVariables>(
                operationName,
                query,
                variables,
                refreshed.accessToken,
                signal,
            );
        }
    }

    if (response.errors?.length) throw new LensGraphQLError(response.errors);
    if (!response.data) throw new Error(`Lens GraphQL operation ${operationName} returned no data.`);

    return response.data;
}
