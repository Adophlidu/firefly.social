/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ComposeActions } from '#/components/Compose/ComposeActions/index.js';

const { composeState } = vi.hoisted(() => ({
    composeState: {
        type: 'compose' as 'compose' | 'quote' | 'reply',
        // Filled in by beforeEach; enum members are not available this early.
        availableSources: [] as string[],
        useFireflyLensAccount: false,
        composeKind: undefined as 'take' | 'take-reply' | undefined,
        hasOwnLensAccounts: false,
    },
}));

function stub(name: string) {
    return () => createElement('div', { 'data-testid': name });
}

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: {} } }));
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsMedium: () => true }));
vi.mock('#/components/Compose/ComposeActions/ChannelAction.js', () => ({
    ChooseChannelAction: ({ source }: { source: string }) =>
        createElement('div', { 'data-testid': `channel-action-${source}` }),
}));
vi.mock('#/components/Compose/ComposeActions/PlatformAction.js', () => ({ PlatformAction: stub('platform-action') }));
vi.mock('#/components/Compose/ComposeActions/TakeAccountAction.js', () => ({
    TakeAccountAction: stub('take-account-action'),
    TakeAccountPanel: stub('take-account-panel'),
    useCanSwitchTakeAccount: () => composeState.hasOwnLensAccounts,
}));
vi.mock('#/components/Compose/ComposeActions/ReplyRestrictionAction.js', () => ({
    ReplyRestrictionAction: stub('restriction-action'),
}));
vi.mock('#/components/Compose/ComposeActions/ComposeActionPopover.js', () => ({
    ComposeActionPopover: stub('popover'),
}));
vi.mock('#/components/Compose/ComposeActions/AddThread.js', () => ({ AddThread: stub('add-thread') }));
vi.mock('#/components/Compose/ComposeActions/EmojiAction.js', () => ({ EmojiAction: stub('emoji') }));
vi.mock('#/components/Compose/ComposeActions/MediaAction.js', () => ({ MediaAction: stub('media') }));
vi.mock('#/components/Compose/ComposeActions/RedPacketAction.js', () => ({ RedPacketAction: stub('red-packet') }));
vi.mock('#/components/Compose/ChannelSearchPanel.js', () => ({ ChannelSearchPanel: stub('channel-panel') }));
vi.mock('#/components/Compose/ComposeSend.js', () => ({ ComposeSend: stub('send') }));
vi.mock('#/components/Compose/PostBy.js', () => ({ PostBy: stub('post-by') }));
vi.mock('#/components/Compose/ReplyRestriction.js', () => ({ ReplyRestriction: stub('restriction') }));
vi.mock('#/components/Compose/SchedulePostEntryButton.js', () => ({ SchedulePostEntryButton: stub('schedule') }));
vi.mock('#/components/Gif/GifEntryButton.js', () => ({ GifEntryButton: stub('gif') }));
vi.mock('#/components/Poll/PollButton.js', () => ({ PollButton: stub('poll') }));
vi.mock('#/helpers/getCurrentPostImageLimits.js', () => ({
    getCurrentPostImageLimits: () => 4,
    getCurrentPostGifLimits: () => 4,
    getCurrentPostVideoLimits: () => 1,
}));
vi.mock('#/hooks/useCompositePost.js', () => ({
    useCompositePost: () => ({
        availableSources: composeState.availableSources,
        images: [],
        videos: [],
        poll: null,
        rpPayload: null,
        isAnonymous: false,
        restriction: 'Everyone',
        useFireflyLensAccount: composeState.useFireflyLensAccount,
        composeKind: composeState.composeKind,
    }),
}));
vi.mock('#/store/useComposeStore.js', () => ({
    useComposeStateStore: () => ({
        type: composeState.type,
        posts: [{ postError: {} }],
        lockThread: composeState.useFireflyLensAccount,
        updateRestriction: vi.fn(),
    }),
}));
vi.mock('#/store/useComposeScheduleStore.js', () => ({
    useComposeScheduleStateStore: () => ({ scheduleTime: null, disableSchedule: false }),
}));

afterEach(cleanup);

describe('ComposeActions channel chip', () => {
    beforeEach(() => {
        composeState.type = 'compose';
        composeState.availableSources = [Source.Lens];
        composeState.useFireflyLensAccount = false;
        composeState.composeKind = undefined;
        composeState.hasOwnLensAccounts = false;
    });

    test('an ordinary Lens compose shows the Lens channel chip', () => {
        render(createElement(ComposeActions));

        expect(screen.queryByTestId(`channel-action-${Source.Lens}`)).not.toBeNull();
    });

    test('a Take compose shows no pills: no Lens channel chip, Share to or reply scope', () => {
        composeState.useFireflyLensAccount = true;
        composeState.composeKind = 'take';
        render(createElement(ComposeActions));

        expect(screen.queryByTestId(`channel-action-${Source.Lens}`)).toBeNull();
        expect(screen.queryByTestId('platform-action')).toBeNull();
        expect(screen.queryByTestId('restriction-action')).toBeNull();
    });

    test('a regular compose keeps the reply scope', () => {
        render(createElement(ComposeActions));

        expect(screen.queryByTestId('restriction-action')).not.toBeNull();
    });

    test('a Take reply shows no pills at all', () => {
        composeState.type = 'reply';
        composeState.useFireflyLensAccount = true;
        composeState.composeKind = 'take-reply';
        render(createElement(ComposeActions));

        expect(screen.queryByTestId('platform-action')).toBeNull();
        expect(screen.queryByTestId('restriction-action')).toBeNull();
        expect(screen.queryByTestId(`channel-action-${Source.Lens}`)).toBeNull();
    });

    test('a regular compose keeps Share to', () => {
        render(createElement(ComposeActions));

        expect(screen.queryByTestId('platform-action')).not.toBeNull();
    });

    test('a compose through the Firefly Lens account that is not a Take keeps the Lens channel chip', () => {
        composeState.useFireflyLensAccount = true;
        render(createElement(ComposeActions));

        expect(screen.queryByTestId(`channel-action-${Source.Lens}`)).not.toBeNull();
    });

    test('a Take with own Lens accounts offers the Post as account pill', () => {
        composeState.useFireflyLensAccount = true;
        composeState.composeKind = 'take';
        composeState.hasOwnLensAccounts = true;
        render(createElement(ComposeActions));

        expect(screen.queryByTestId('take-account-action')).not.toBeNull();
        expect(screen.queryByTestId('platform-action')).toBeNull();
    });

    test('a Take from an own Lens account still hides Share to and the reply scope', () => {
        composeState.useFireflyLensAccount = false;
        composeState.composeKind = 'take';
        composeState.hasOwnLensAccounts = true;
        render(createElement(ComposeActions));

        expect(screen.queryByTestId('platform-action')).toBeNull();
        expect(screen.queryByTestId('restriction-action')).toBeNull();
    });

    test('a Take reply offers the account pill too', () => {
        composeState.type = 'reply';
        composeState.useFireflyLensAccount = true;
        composeState.composeKind = 'take-reply';
        composeState.hasOwnLensAccounts = true;
        render(createElement(ComposeActions));

        expect(screen.queryByTestId('take-account-action')).not.toBeNull();
        expect(screen.queryByTestId('platform-action')).toBeNull();
    });
});
