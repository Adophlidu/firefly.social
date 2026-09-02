import { STATUS } from '@dimensiondev/enums';
import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { envState, flagState } = vi.hoisted(() => ({
    envState: { NEXT_PUBLIC_CHAT: 'disabled' },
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
    flagState.messages = false;
    flagState.perpetuals = true;
});

describe('disabled routes handler', () => {
    test.each(['/messages', '/en/messages'])('returns 404 for %s while the DM flag is off', (pathname) => {
        expect(visit(pathname)).toHaveProperty('status', 404);
    });

    test.each(['/dm-iframe', '/dm-iframe/index.html'])('returns 404 for %s until the DM flag is on', (pathname) => {
        expect(visit(pathname)).toHaveProperty('status', 404);
    });

    test('the DM flag opens the /dm-iframe rewrite and /messages together', () => {
        flagState.messages = true;

        expect(visit('/dm-iframe')).toBeUndefined();
        expect(visit('/messages')).toBeUndefined();
        expect(visit('/en/messages')).toBeUndefined();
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
