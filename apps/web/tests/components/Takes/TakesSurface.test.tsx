// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { InlineComposeProps } from '#/components/Compose/InlineCompose.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';

const mocks = vi.hoisted(() => ({
    fireflyLensProfile: null as { profileId: string } | null,
    inlineProps: null as InlineComposeProps | null,
}));

vi.mock('#/components/Compose/InlineCompose.js', () => ({
    InlineCompose: (props: InlineComposeProps) => {
        mocks.inlineProps = props;
        return null;
    },
}));
vi.mock('#/components/Takes/TakesList.js', () => ({ TakesList: () => null }));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: { use: { currentProfile: () => mocks.fireflyLensProfile } },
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
    test('without the Firefly Lens account the composer is not rendered', () => {
        mocks.fireflyLensProfile = null;
        expect(renderSection({ composeKind: 'take', lockThread: true })).toBeNull();
    });

    test('with the Firefly Lens account the composer gets the surface payload', () => {
        mocks.fireflyLensProfile = { profileId: '0x01' };
        const composeProps: ComposeModalOpenProps = { composeKind: 'take', lockThread: true };
        const props = renderSection(composeProps);
        expect(props?.isLogin).toBe(true);
        expect(props?.openProps).toBe(composeProps);
    });
});
