// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { InlineComposeProps } from '#/components/Compose/InlineCompose.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';

const mocks = vi.hoisted(() => ({
    isLogin: false,
    openLoginModalWithGuard: vi.fn(),
    inlineProps: null as InlineComposeProps | null,
}));

vi.mock('#/components/Compose/InlineCompose.js', () => ({
    InlineCompose: (props: InlineComposeProps) => {
        mocks.inlineProps = props;
        return null;
    },
}));
vi.mock('#/components/Takes/TakesList.js', () => ({ TakesList: () => null }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLoginModalWithGuard }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.isLogin }));

const { TakesSurface } = await import('#/components/Takes/TakesSurface.js');

function renderSection(composeProps: ComposeModalOpenProps | null) {
    render(
        <TakesSurface
            queryFilter={{ oneOf: ['ltp1'] }}
            queryScopeKey="scope"
            composeProps={composeProps}
            replyComposeOptions={{}}
        />,
    );
    const props = mocks.inlineProps;
    if (!props) throw new Error('InlineCompose was not rendered');
    return props;
}

afterEach(() => {
    cleanup();
    mocks.inlineProps = null;
    mocks.openLoginModalWithGuard.mockReset();
});

describe('TakesSurface inline "Share your take…" composer', () => {
    test('signed out: the composer stays visible and asks for the login modal', () => {
        mocks.isLogin = false;
        const props = renderSection(null);
        expect(props.isLogin).toBe(false);
        props.onRequireLogin?.();
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledTimes(1);
    });

    test('signed in: the composer gets the surface payload', () => {
        mocks.isLogin = true;
        const composeProps: ComposeModalOpenProps = { composeKind: 'take', lockThread: true };
        const props = renderSection(composeProps);
        expect(props.isLogin).toBe(true);
        expect(props.openProps).toBe(composeProps);
    });
});
