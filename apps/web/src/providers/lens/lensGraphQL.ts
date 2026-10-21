import { SessionType } from '@dimensiondev/enums';

import { fetchJson } from '#/helpers/fetchJson.js';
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
    const accessToken = options?.accessToken ?? session?.token;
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
