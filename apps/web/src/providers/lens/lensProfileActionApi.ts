import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';

const LENS_FOLLOW_ACCOUNT_MUTATION = `
    mutation FireflyLensFollowAccount($request: CreateFollowRequest!) {
        value: follow(request: $request) {
            __typename
            ... on AccountFollowOperationValidationFailed {
                reason
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

const LENS_UNFOLLOW_ACCOUNT_MUTATION = `
    mutation FireflyLensUnfollowAccount($request: CreateUnfollowRequest!) {
        value: unfollow(request: $request) {
            __typename
            ... on AccountFollowOperationValidationFailed {
                reason
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

const LENS_MUTE_ACCOUNT_MUTATION = `
    mutation FireflyLensMuteAccount($request: MuteRequest!) {
        value: mute(request: $request)
    }
`;

const LENS_UNMUTE_ACCOUNT_MUTATION = `
    mutation FireflyLensUnmuteAccount($request: MuteRequest!) {
        value: unmute(request: $request)
    }
`;

const LENS_REPORT_ACCOUNT_MUTATION = `
    mutation FireflyLensReportAccount($request: ReportAccountRequest!) {
        value: reportAccount(request: $request)
    }
`;

const LENS_BLOCK_ACCOUNT_MUTATION = `
    mutation FireflyLensBlockAccount($request: BlockRequest!) {
        value: block(request: $request) {
            __typename
            ... on AccountBlockedResponse {
                hash
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

const LENS_UNBLOCK_ACCOUNT_MUTATION = `
    mutation FireflyLensUnblockAccount($request: UnblockRequest!) {
        value: unblock(request: $request) {
            __typename
            ... on AccountUnblockedResponse {
                hash
            }
            ... on SponsoredTransactionRequest {
                reason
            }
            ... on SelfFundedTransactionRequest {
                reason
            }
            ... on TransactionWillFail {
                reason
            }
        }
    }
`;

interface LensAccountRequest {
    account: string;
}

interface LensReportAccountRequest extends LensAccountRequest {
    reason: 'REPETITIVE_SPAM';
}

interface LensAccountOperationResult {
    __typename: string;
    reason?: string;
}

async function executeLensAccountOperation(
    operationName: string,
    mutation: string,
    account: string,
    successType: string,
    idempotentError: RegExp,
    signal?: AbortSignal,
) {
    try {
        const { value } = await queryLensGraphQL<
            { value: LensAccountOperationResult },
            { request: LensAccountRequest }
        >(operationName, mutation, { request: { account } }, signal);
        if (value.__typename === successType || (value.reason && idempotentError.test(value.reason))) return;
        throw new Error(value.reason || `Lens ${operationName} failed`);
    } catch (error) {
        if (error instanceof Error && idempotentError.test(error.message)) return;
        throw error;
    }
}

async function executeLensVoidMutation<TRequest>(
    operationName: string,
    mutation: string,
    request: TRequest,
    signal?: AbortSignal,
) {
    const { value } = await queryLensGraphQL<{ value: unknown }, { request: TRequest }>(
        operationName,
        mutation,
        { request },
        signal,
    );
    if (value !== null) throw new Error(`Lens ${operationName} failed`);
}

export async function followLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensAccountOperation(
        'FireflyLensFollowAccount',
        LENS_FOLLOW_ACCOUNT_MUTATION,
        account,
        'FollowResponse',
        /already following/i,
        signal,
    );
}

export async function unfollowLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensAccountOperation(
        'FireflyLensUnfollowAccount',
        LENS_UNFOLLOW_ACCOUNT_MUTATION,
        account,
        'UnfollowResponse',
        /is not following/i,
        signal,
    );
}

export async function blockLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensAccountOperation(
        'FireflyLensBlockAccount',
        LENS_BLOCK_ACCOUNT_MUTATION,
        account,
        'AccountBlockedResponse',
        /already blocked/i,
        signal,
    );
}

export async function unblockLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensAccountOperation(
        'FireflyLensUnblockAccount',
        LENS_UNBLOCK_ACCOUNT_MUTATION,
        account,
        'AccountUnblockedResponse',
        /have not blocked|not blocked/i,
        signal,
    );
}

export async function muteLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensVoidMutation('FireflyLensMuteAccount', LENS_MUTE_ACCOUNT_MUTATION, { account }, signal);
}

export async function unmuteLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensVoidMutation('FireflyLensUnmuteAccount', LENS_UNMUTE_ACCOUNT_MUTATION, { account }, signal);
}

export async function reportLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensVoidMutation<LensReportAccountRequest>(
        'FireflyLensReportAccount',
        LENS_REPORT_ACCOUNT_MUTATION,
        { account, reason: 'REPETITIVE_SPAM' },
        signal,
    );
}
