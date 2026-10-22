import { AuthenticationError, NotFoundError } from '@dimensiondev/utils/error';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import type * as FireflyLensSessionHolderModule from '#/providers/firefly-lens/SessionHolder.js';

const LENS_API_URL = 'https://api.lens.xyz/graphql';
const ACCESS_TOKEN_EXPIRY_BUFFER_MS = 30_000;

interface FireflyLensGraphQLErrorPayload {
    message: string;
    extensions?: {
        code?: string;
    };
}

interface FireflyLensGraphQLResponse<T> {
    data?: T;
    errors?: FireflyLensGraphQLErrorPayload[];
}

class FireflyLensGraphQLError extends Error {
    constructor(public readonly errors: FireflyLensGraphQLErrorPayload[]) {
        super(errors.map((error) => error.message).join(', '));
        this.name = 'FireflyLensGraphQLError';
    }
}

function hasAuthenticationError(response: FireflyLensGraphQLResponse<unknown>) {
    return response.errors?.some((error) => error.extensions?.code === 'UNAUTHENTICATED') ?? false;
}

/**
 * Execute one FireflyLens GraphQL request without resolving or refreshing credentials.
 * Refresh mutations use this low-level call so an expired access token is never sent
 * alongside the refresh token.
 */
export async function executeFireflyLensGraphQL<TData, TVariables>(
    operationName: string,
    query: string,
    variables: TVariables,
    signal?: AbortSignal,
    accessToken?: string,
) {
    return fetchJson<FireflyLensGraphQLResponse<TData>>(LENS_API_URL, {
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

const refreshPromises = new WeakMap<FireflyLensSession, Promise<{ accessToken: string } | null>>();
let sessionHolderModule: Promise<typeof FireflyLensSessionHolderModule> | undefined;

async function refreshFireflyLensAccessToken(session: FireflyLensSession, expectedSession: FireflyLensSession | null) {
    const pending = refreshPromises.get(session);
    if (pending) return pending;
    const context = {
        credentials: {
            accessToken: session.token,
            refreshToken: session.refreshToken,
            idToken: session.identityToken,
        },
        expectedSession,
    };
    const promise = import('#/providers/firefly-lens/createSessionClient.js')
        .then(({ retryOnAutoRefreshError }) => retryOnAutoRefreshError(undefined, context))
        .finally(() => refreshPromises.delete(session));
    refreshPromises.set(session, promise);
    return promise;
}

function accessTokenExpiry(token: string) {
    const [, encodedPayload] = token.split('.');
    if (!encodedPayload) return 0;

    try {
        const payload = JSON.parse(
            atob(
                encodedPayload
                    .replaceAll('-', '+')
                    .replaceAll('_', '/')
                    .padEnd(Math.ceil(encodedPayload.length / 4) * 4, '='),
            ),
        ) as { exp?: unknown };
        return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
    } catch {
        return 0;
    }
}

function shouldRefreshAccessToken(token: string) {
    return accessTokenExpiry(token) <= Date.now() + ACCESS_TOKEN_EXPIRY_BUFFER_MS;
}

/**
 * Execute a Firefly Social Account GraphQL operation. The account is deliberately
 * resolved from the FireflyLens session slot only; ordinary Lens credentials never
 * participate in this request or its refresh path.
 */
export async function queryFireflyLensGraphQL<TData, TVariables>(
    operationName: string,
    query: string,
    variables: TVariables,
    signal?: AbortSignal,
    sessionOverride?: FireflyLensSession,
): Promise<TData> {
    const { fireflyLensSessionHolder } = await (sessionHolderModule ??=
        import('#/providers/firefly-lens/SessionHolder.js'));
    const session = sessionOverride ?? fireflyLensSessionHolder.sessionRequired;
    let accessToken = session.token;
    let expectedSession = fireflyLensSessionHolder.session;

    if (shouldRefreshAccessToken(accessToken)) {
        const refreshed = await refreshFireflyLensAccessToken(session, expectedSession);
        signal?.throwIfAborted();
        if (!refreshed) throw new AuthenticationError('Unable to refresh Firefly Lens session');
        accessToken = refreshed.accessToken;
        expectedSession = fireflyLensSessionHolder.session;
    }

    let response = await executeFireflyLensGraphQL<TData, TVariables>(
        operationName,
        query,
        variables,
        signal,
        accessToken,
    );

    if (hasAuthenticationError(response)) {
        const refreshed = await refreshFireflyLensAccessToken(session, expectedSession);
        signal?.throwIfAborted();
        if (!refreshed) throw new AuthenticationError('Unable to refresh Firefly Lens session');
        response = await executeFireflyLensGraphQL<TData, TVariables>(
            operationName,
            query,
            variables,
            signal,
            refreshed.accessToken,
        );
    }

    if (response.errors?.length) {
        const error = new FireflyLensGraphQLError(response.errors);
        if (error.message.includes('Unknown post slug supplied')) throw new NotFoundError(error.message);
        throw error;
    }
    if (!response.data) throw new Error(`Firefly Lens GraphQL operation ${operationName} returned no data.`);

    return response.data;
}
