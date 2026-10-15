import type { AnyAccountBalance } from '@lens-protocol/client';

import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/funds.ts#L14-L63
// fields: https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/common.ts
const LENS_ACCOUNT_BALANCES_QUERY = `
    query FireflyLensAccountBalances($request: AccountBalancesRequest!) {
        value: accountBalances(request: $request) {
            __typename
            ... on Erc20Amount {
                asset {
                    __typename
                    name
                    symbol
                    decimals
                    contract {
                        __typename
                        address
                        chainId
                    }
                }
                value
            }
            ... on NativeAmount {
                asset {
                    __typename
                    name
                    symbol
                    decimals
                }
                value
            }
            ... on Erc20BalanceError {
                reason
                token
            }
            ... on NativeBalanceError {
                reason
            }
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L233-L242
// The login list only consumes the returned account's address to restore its ordering.
const LENS_LAST_LOGGED_IN_ACCOUNT_QUERY = `
    query FireflyLensLastLoggedInAccount($request: LastLoggedInAccountRequest!) {
        value: lastLoggedInAccount(request: $request) {
            address
        }
    }
`;

export async function fetchLensAccountBalances(tokens: Array<`0x${string}`>, includeNative = false) {
    const { value } = await queryLensGraphQL<
        { value: AnyAccountBalance[] },
        { request: { tokens: Array<`0x${string}`>; includeNative: boolean } }
    >('FireflyLensAccountBalances', LENS_ACCOUNT_BALANCES_QUERY, { request: { tokens, includeNative } });
    return value;
}

export async function fetchLensLastLoggedInAccount(address: string) {
    const { value } = await queryLensGraphQL<{ value: { address: string } | null }, { request: { address: string } }>(
        'FireflyLensLastLoggedInAccount',
        LENS_LAST_LOGGED_IN_ACCOUNT_QUERY,
        { request: { address } },
        undefined,
        { withSession: false },
    );
    return value;
}
