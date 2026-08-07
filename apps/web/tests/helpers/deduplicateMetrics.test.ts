import { SourceInURL } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { deduplicateMetrics } from '#/helpers/deduplicateMetrics.js';
import type { MetricsMetaInfo } from '#/providers/types/Firefly.js';

function createMetric(
    platform: MetricsMetaInfo['platform'],
    profileId: string,
    profileHandle: string,
    loginTime: string,
) {
    return {
        identity: `${platform}:${profileId}`,
        ciphertext: profileHandle,
        metaInfo: {
            platform,
            profileId,
            profileHandle,
            loginTime,
            name: profileHandle,
            avatar: '',
        },
    };
}

describe('deduplicateMetrics', () => {
    test('deduplicates Lens profile IDs case-insensitively and keeps the latest record', () => {
        const oldMetric = createMetric(
            SourceInURL.Lens,
            '0x078f9cc2864edbfedeb8cc34d5a63df91787bedd',
            'ff-2974712182.lens',
            '1785388936571',
        );
        const latestMetric = createMetric(
            SourceInURL.Lens,
            '0x078F9Cc2864EdbFEDeb8cc34d5a63dF91787BEdD',
            'ff-2974712182',
            '1785392535571',
        );

        expect(deduplicateMetrics([oldMetric, latestMetric])).toEqual([latestMetric]);
    });

    test('does not use the Lens handle to identify an account', () => {
        const oldMetric = createMetric(
            SourceInURL.Lens,
            '0x0000000000000000000000000000000000000001',
            'alice.lens',
            '1',
        );
        const latestMetric = createMetric(SourceInURL.Lens, '0x0000000000000000000000000000000000000001', 'alice', '2');

        expect(deduplicateMetrics([oldMetric, latestMetric])).toEqual([latestMetric]);
    });

    test('keeps distinct profiles and platform identities', () => {
        const lensMetric = createMetric(SourceInURL.Lens, '0x0000000000000000000000000000000000000001', 'alice', '1');
        const otherLensMetric = createMetric(
            SourceInURL.Lens,
            '0x0000000000000000000000000000000000000002',
            'bob',
            '2',
        );
        const farcasterMetric = createMetric(SourceInURL.Farcaster, lensMetric.metaInfo.profileId, 'alice', '3');

        expect(deduplicateMetrics([lensMetric, otherLensMetric, farcasterMetric])).toEqual([
            lensMetric,
            otherLensMetric,
            farcasterMetric,
        ]);
    });

    test('keeps non-Lens profile ID comparison case-sensitive', () => {
        const metric = createMetric('bluesky', 'did:plc:Alice', 'alice.bsky.social', '1');
        const otherMetric = createMetric('bluesky', 'did:plc:alice', 'other.bsky.social', '2');

        expect(deduplicateMetrics([metric, otherMetric])).toEqual([metric, otherMetric]);
    });
});
