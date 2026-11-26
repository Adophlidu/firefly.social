/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import type { ComposeType, CompositePost } from '#/types/compose.js';

const state = vi.hoisted(() => ({ type: 'compose' as ComposeType, post: {} as Partial<CompositePost> }));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: {} } }));
vi.mock('#/components/Compose/ComposeActions/index.js', () => ({ ComposeActions: () => null }));
vi.mock('#/components/Compose/ComposeContent.js', () => ({ ComposeContent: () => null }));
vi.mock('#/components/Compose/ComposeThreadContent.js', () => ({ ComposeThreadContent: () => null }));
vi.mock('#/components/Compose/SchedulePostEntryButton.js', () => ({ SchedulePostEntryButton: () => null }));
vi.mock('#/components/Compose/UploadDropArea.js', () => ({ UploadDropArea: () => null }));
vi.mock('#/components/Compose/useUpdateImages.js', () => ({ useUpdateImages: () => vi.fn() }));
vi.mock('#/components/Compose/useUpdateVideos.js', () => ({ useUpdateVideos: () => vi.fn() }));
vi.mock('#/store/useComposeStore.js', () => ({
    useComposeStateStore: () => ({ type: state.type, posts: [state.post] }),
}));

const { Title } = await import('#/components/Compose/ComposeUI.js');

afterEach(cleanup);

function title(type: ComposeType, post: Partial<CompositePost>) {
    state.type = type;
    state.post = post;
    render(createElement(Title));
    return document.body.textContent;
}

describe('compose title', () => {
    test('a Take compose is titled New Take', () => {
        expect(title('compose', { useFireflyLensAccount: true, composeKind: 'take' })).toBe('New Take');
    });

    test('a Take reply keeps the Reply title', () => {
        expect(title('reply', buildTakeReplyOptions())).toBe('Reply');
    });

    test('an ordinary Lens compose is titled Compose', () => {
        expect(title('compose', {})).toBe('Compose');
    });

    test('a compose through the Firefly Lens account that is not a Take is titled Compose', () => {
        expect(title('compose', { useFireflyLensAccount: true })).toBe('Compose');
        expect(screen.queryByText('New Take')).toBeNull();
    });
});
