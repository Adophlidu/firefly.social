// @vitest-environment jsdom

import { cleanup, render, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

const { replace, state, writeHomeSessionHint } = vi.hoisted(() => ({
    replace: vi.fn(),
    state: {
        pathname: '/following/posts',
    },
    writeHomeSessionHint: vi.fn(),
}));

vi.mock('#/components/FollowingFeedSkeleton.js', () => ({ FollowingFeedSkeleton: NullComponent }));
vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ replace }),
}));
vi.mock('next/navigation.js', () => ({
    usePathname: () => state.pathname,
}));
vi.mock('#/helpers/homeSessionHint.js', () => ({ writeHomeSessionHint }));

import { HomeSessionRecovery } from '#/components/HomeSessionRecovery.js';

describe('HomeSessionRecovery', () => {
    beforeEach(() => {
        state.pathname = '/following/posts';
        replace.mockClear();
        writeHomeSessionHint.mockClear();
    });

    afterEach(cleanup);

    test('writes the final signed-out hint and redirects with the locale', async () => {
        state.pathname = '/zh-Hans/following/posts';
        render(createElement(HomeSessionRecovery));

        await waitFor(() => expect(replace).toHaveBeenCalledWith('/zh-Hans/signup'));
        expect(writeHomeSessionHint).toHaveBeenCalledWith('0');
    });

    test('redirects to the unprefixed signup route when no locale is present', async () => {
        render(createElement(HomeSessionRecovery));

        await waitFor(() => expect(replace).toHaveBeenCalledWith('/signup'));
        expect(writeHomeSessionHint).toHaveBeenCalledWith('0');
    });
});
