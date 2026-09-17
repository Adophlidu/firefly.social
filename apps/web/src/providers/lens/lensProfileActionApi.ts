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

interface LensAccountRequest {
    account: string;
}

interface LensReportAccountRequest extends LensAccountRequest {
    reason: 'REPETITIVE_SPAM';
}

interface LensFollowResult {
    __typename: string;
    reason?: string;
}

async function executeLensFollowMutation(
    operationName: string,
    mutation: string,
    account: string,
    successType: string,
    idempotentError: RegExp,
    signal?: AbortSignal,
) {
    try {
        const { value } = await queryLensGraphQL<{ value: LensFollowResult }, { request: LensAccountRequest }>(
            operationName,
            mutation,
            { request: { account } },
            signal,
        );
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
    await executeLensFollowMutation(
        'FireflyLensFollowAccount',
        LENS_FOLLOW_ACCOUNT_MUTATION,
        account,
        'FollowResponse',
        /already following/i,
        signal,
    );
}

export async function unfollowLensAccount(account: string, signal?: AbortSignal): Promise<void> {
    await executeLensFollowMutation(
        'FireflyLensUnfollowAccount',
        LENS_UNFOLLOW_ACCOUNT_MUTATION,
        account,
        'UnfollowResponse',
        /is not following/i,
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
