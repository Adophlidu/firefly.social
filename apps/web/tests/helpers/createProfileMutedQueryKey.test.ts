import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { createProfileMutedQueryKey, resolveProfileMutedViewerSource } from '#/helpers/createProfileMutedQueryKey.js';

describe('createProfileMutedQueryKey', () => {
    it('isolates the same target relationship by viewer profile', () => {
        const firstViewer = createProfileMutedQueryKey(Source.Bsky, 'did:plc:target', 'did:plc:viewer-a');
        const secondViewer = createProfileMutedQueryKey(Source.Bsky, 'did:plc:target', 'did:plc:viewer-b');

        expect(firstViewer).not.toEqual(secondViewer);
        expect(firstViewer).toEqual(['profile-is-muted', Source.Bsky, 'did:plc:target', 'did:plc:viewer-a']);
    });

    it('uses the session owner that actually resolves the muted relation', () => {
        expect(resolveProfileMutedViewerSource(Source.Bsky)).toBe(Source.Bsky);
        expect(resolveProfileMutedViewerSource(Source.Twitter)).toBe(Source.Twitter);
        expect(resolveProfileMutedViewerSource(Source.Farcaster)).toBe(Source.Firefly);
        expect(resolveProfileMutedViewerSource(Source.Lens)).toBe(Source.Firefly);
        expect(resolveProfileMutedViewerSource(Source.Wallet)).toBe(Source.Firefly);
    });
});
