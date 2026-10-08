import { MetadataAttributeType } from '@dimensiondev/enums';
import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';

import { GroveStorageProvider } from '#/providers/lens/Grove.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import type { ProfileEditable } from '#/providers/types/SocialMedia.js';

const LENS_SET_ACCOUNT_METADATA_MUTATION = `
    mutation FireflyLensSetAccountMetadata($request: SetAccountMetadataRequest!) {
        value: setAccountMetadata(request: $request) {
            __typename
            ... on SetAccountMetadataResponse {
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

const LENS_TRANSACTION_STATUS_QUERY = `
    query FireflyLensTransactionStatus($request: TransactionStatusRequest!) {
        value: transactionStatus(request: $request) {
            __typename
            ... on FailedTransactionStatus {
                reason
            }
        }
    }
`;

interface LensOperationResult {
    __typename: string;
    hash?: string;
    reason?: string;
}

interface LensTransactionStatus {
    __typename: string;
    reason?: string;
}

interface LensAccountMetadataAttribute {
    type: MetadataAttributeType.STRING;
    key: 'location' | 'website';
    value: string;
}

function createLensAccountMetadata(profile: ProfileEditable) {
    const attributes: LensAccountMetadataAttribute[] = [];
    if (profile.website)
        attributes.push({ type: MetadataAttributeType.STRING, key: 'website', value: profile.website });
    if (profile.location)
        attributes.push({ type: MetadataAttributeType.STRING, key: 'location', value: profile.location });

    return {
        $schema: 'https://json-schemas.lens.dev/account/1.0.0.json',
        lens: {
            id: crypto.randomUUID(),
            ...(profile.displayName ? { name: profile.displayName } : {}),
            ...(profile.bio ? { bio: profile.bio } : {}),
            ...(profile.pfp ? { picture: profile.pfp } : {}),
            ...(attributes.length ? { attributes } : {}),
        },
    };
}

async function waitForLensTransaction(txHash: string, signal?: AbortSignal) {
    await retry(
        async () => {
            const { value } = await queryLensGraphQL<{ value: LensTransactionStatus }, { request: { txHash: string } }>(
                'FireflyLensTransactionStatus',
                LENS_TRANSACTION_STATUS_QUERY,
                { request: { txHash } },
                signal,
            );
            if (value.__typename === 'FinishedTransactionStatus') return;
            if (value.__typename === 'FailedTransactionStatus') {
                throw new Error(value.reason || 'Lens metadata transaction failed');
            }
            throw new InvalidResultError();
        },
        { signal },
    );
}

export async function updateLensAccountMetadata(profile: ProfileEditable, signal?: AbortSignal): Promise<void> {
    const metadata = await GroveStorageProvider.uploadJson(createLensAccountMetadata(profile));
    const { value } = await queryLensGraphQL<{ value: LensOperationResult }, { request: { metadataUri: string } }>(
        'FireflyLensSetAccountMetadata',
        LENS_SET_ACCOUNT_METADATA_MUTATION,
        { request: { metadataUri: metadata.uri } },
        signal,
    );
    if (value.__typename !== 'SetAccountMetadataResponse' || !value.hash) {
        throw new Error(value.reason || 'Lens account metadata update failed');
    }
    await waitForLensTransaction(value.hash, signal);
}
