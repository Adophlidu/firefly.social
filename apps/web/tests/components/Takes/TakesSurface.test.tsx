// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { InlineComposeProps } from '#/components/Compose/InlineCompose.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';

const mocks = vi.hoisted(() => ({
    inlineProps: null as InlineComposeProps | null,
}));

vi.mock('#/components/Compose/InlineCompose.js', () => ({
    InlineCompose: (props: InlineComposeProps) => {
        mocks.inlineProps = props;
        return null;
    },
}));
vi.mock('#/components/Takes/TakesList.js', () => ({ TakesList: () => null }));
vi.mock('#/components/Takes/FireflyLensGate.js', () => ({
    FireflyLensGate: ({ children }: { children: ReactNode }) => children,
}));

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
    return mocks.inlineProps;
}

afterEach(() => {
    cleanup();
    mocks.inlineProps = null;
});

describe('TakesSurface inline "Share your take…" composer', () => {
    test('without a compose payload the composer is left out', () => {
        expect(renderSection(null)).toBeNull();
    });

    test('the composer sits behind the Firefly Lens gate with the surface payload', () => {
        const composeProps: ComposeModalOpenProps = { composeKind: 'take', lockThread: true };
        const props = renderSection(composeProps);
        expect(props?.isLogin).toBe(true);
        expect(props?.openProps).toBe(composeProps);
    });
});
