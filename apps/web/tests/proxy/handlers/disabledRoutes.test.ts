import { STATUS } from '@dimensiondev/enums';
import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { envState, flagState } = vi.hoisted(() => ({
    envState: { NEXT_PUBLIC_CHAT: 'disabled', NEXT_PUBLIC_DM: 'disabled' },
    flagState: { messages: false, perpetuals: true },
}));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));

import { handleDisabledRoutes } from '#/proxy/handlers/disabledRoutes.js';

function visit(pathname: string) {
    return handleDisabledRoutes(new NextRequest(`https://firefly.social${pathname}`));
}

beforeEach(() => {
    envState.NEXT_PUBLIC_CHAT = STATUS.Disabled;
    envState.NEXT_PUBLIC_DM = STATUS.Disabled;
    flagState.messages = false;
    flagState.perpetuals = true;
});

describe('disabled routes handler', () => {
    test.each(['/messages', '/en/messages'])('returns 404 for %s while both DM switches are off', (pathname) => {
        expect(visit(pathname)).toHaveProperty('status', 404);
    });

    test.each(['/messages', '/en/messages'])('serves %s once the standalone DM app is enabled', (pathname) => {
        envState.NEXT_PUBLIC_DM = STATUS.Enabled;

        expect(visit(pathname)).toBeUndefined();
    });

    test('serves /messages while the legacy in-app implementation is enabled', () => {
        flagState.messages = true;

        expect(visit('/messages')).toBeUndefined();
    });

    test.each(['/dm-iframe', '/dm-iframe/index.html'])('returns 404 for %s until the DM flag is on', (pathname) => {
        expect(visit(pathname)).toHaveProperty('status', 404);
    });

    test('the DM flag opens the /dm-iframe rewrite and /messages together', () => {
        envState.NEXT_PUBLIC_DM = STATUS.Enabled;

        expect(visit('/dm-iframe')).toBeUndefined();
        expect(visit('/messages')).toBeUndefined();
    });

    test.each(['/perpetuals', '/zh-Hans/perpetuals', '/perpetuals/BTC', '/zh-Hans/perpetuals/ETH'])(
        'allows enabled route %s to continue',
        (pathname) => {
            expect(visit(pathname)).toBeUndefined();
        },
    );

    test('allows enabled routes to continue', () => {
        expect(visit('/following/posts')).toBeUndefined();
    });
});
