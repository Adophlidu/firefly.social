// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/transactions.ts#L1-L81
export const FIREFLY_LENS_TRANSACTION_RESULT_FIELDS = `
            ... on SponsoredTransactionRequest {
                __typename
                reason
                sponsoredReason
                raw {
                    __typename
                    type
                    to
                    from
                    nonce
                    gasLimit
                    maxFeePerGas
                    maxPriorityFeePerGas
                    data
                    value
                    chainId
                    customData {
                        __typename
                        gasPerPubdata
                        factoryDeps
                        customSignature
                        paymasterParams {
                            __typename
                            paymaster
                            paymasterInput
                        }
                    }
                }
            }
            ... on SelfFundedTransactionRequest {
                __typename
                reason
                selfFundedReason
                raw {
                    __typename
                    type
                    from
                    to
                    nonce
                    gasLimit
                    maxPriorityFeePerGas
                    maxFeePerGas
                    data
                    value
                    chainId
                }
            }
            ... on TransactionWillFail {
                __typename
                reason
            }
`;
