import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import type { LensSessionRefreshedHandler, LensTransactionOperation } from '#/providers/lens/lensTransactionApi.js';
import { LENS_TRANSACTION_RESULT_FIELDS } from '#/providers/lens/lensTransactionApi.js';
import { refreshLensSession } from '#/providers/lens/refreshLensSession.js';
import type { LensSession } from '#/providers/lens/Session.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/accounts/managers.ts
const LENS_ADD_ACCOUNT_MANAGER_MUTATION = `
    mutation FireflyLensAddAccountManager($request: AddAccountManagerRequest!) {
        value: addAccountManager(request: $request) {
            __typename
${LENS_TRANSACTION_RESULT_FIELDS}
        }
    }
`;

interface AddLensAccountManagerRequest {
    address: string;
    permissions: {
        canSetMetadataUri: boolean;
        canTransferNative: boolean;
        canTransferTokens: boolean;
        canExecuteTransactions: boolean;
    };
}

export async function addLensAccountManager(
    request: AddLensAccountManagerRequest,
    signal?: AbortSignal,
    session?: LensSession,
    onSessionRefreshed?: LensSessionRefreshedHandler,
): Promise<LensTransactionOperation> {
    let activeSession = session;
    const { value } = await queryLensGraphQL<
        { value: LensTransactionOperation | null },
        { request: AddLensAccountManagerRequest }
    >(
        'FireflyLensAddAccountManager',
        LENS_ADD_ACCOUNT_MANAGER_MUTATION,
        { request },
        signal,
        activeSession
            ? {
                  accessToken: activeSession.token,
                  refreshAccessToken: async () => {
                      const currentSession = activeSession;
                      if (!currentSession) throw new Error('Lens session is unavailable');
                      const refreshedSession = await refreshLensSession(currentSession);
                      activeSession = refreshedSession;
                      onSessionRefreshed?.(refreshedSession);
                      return { accessToken: refreshedSession.token };
                  },
              }
            : undefined,
    );
    if (!value) throw new Error('Lens add account manager returned no operation result');
    return value;
}
