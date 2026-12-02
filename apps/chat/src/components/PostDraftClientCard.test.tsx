import { PostDraftCard } from '@dimensiondev/ui/PostDraftCard';
import { isValidElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderPostDraftClientCard } from '#/components/PostDraftClientCard.js';
import { requestHostOpenComposer } from '#/lib/iframeBridge.js';

const { embedded } = vi.hoisted(() => ({ embedded: { value: true } }));

vi.mock('#/lib/iframeBridge.js', () => ({
    isEmbedded: () => embedded.value,
    requestHostOpenComposer: vi.fn(),
}));

afterEach(() => {
    embedded.value = true;
});

const PAYLOAD = { text: 'gm\n\nshipping today', platform: 'twitter' };

describe('renderPostDraftClientCard', () => {
    it('adds "Edit & publish" inside the Firefly host', () => {
        const node = renderPostDraftClientCard('@firefly/post-draft', PAYLOAD);
        expect(isValidElement(node)).toBe(true);
        if (!isValidElement<{ data: unknown; onOpenComposer?: unknown }>(node)) return;
        expect(node.type).toBe(PostDraftCard);
        expect(node.props.data).toEqual({ text: 'gm\n\nshipping today', platform: 'twitter', title: undefined });
        expect(node.props.onOpenComposer).toBe(requestHostOpenComposer);
    });

    it('falls through to the Copy-only card standalone', () => {
        embedded.value = false;
        expect(renderPostDraftClientCard('@firefly/post-draft', PAYLOAD)).toBeUndefined();
    });

    it('falls through to the Copy-only card when compact', () => {
        expect(renderPostDraftClientCard('@firefly/post-draft', PAYLOAD, { compact: true })).toBeUndefined();
    });

    it('renders nothing for an invalid payload', () => {
        expect(renderPostDraftClientCard('@firefly/post-draft', { text: '' })).toBeNull();
        expect(renderPostDraftClientCard('@firefly/post-draft', { text: 'gm', platform: 'myspace' })).toBeNull();
    });

    it('leaves other cards alone', () => {
        expect(renderPostDraftClientCard('@firefly/perps-card', { coin: 'BTC' })).toBeUndefined();
    });
});
