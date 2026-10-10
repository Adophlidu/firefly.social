import { STATUS } from '@dimensiondev/enums';
import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { external, internal } = vi.hoisted(() => ({
    external: { NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE: 'enabled' },
    internal: { FIREFLY_DEV_KEY: 's3cret' as string | undefined },
}));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external, internal } }));

import { handleDevKeyGate } from '#/proxy/handlers/devKeyGate.js';

function visit(cookie?: string) {
    return handleDevKeyGate(
        new NextRequest('https://firefly.social/en/home', {
            headers: cookie ? { cookie: `firefly_dev_key=${cookie}` } : {},
        }),
    );
}

beforeEach(() => {
    external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE = STATUS.Enabled;
    internal.FIREFLY_DEV_KEY = 's3cret';
});

describe('dev key gate', () => {
    test('does nothing while the flag is off', () => {
        external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE = STATUS.Disabled;
        expect(visit()).toBeUndefined();
    });

    test('lets a visitor with the right key through', () => {
        expect(visit('s3cret')).toBeUndefined();
    });

    test('serves the key form, uncached, to a visitor without a key', async () => {
        const response = visit();

        expect(response?.status).toBe(401);
        expect(response?.headers.get('Cache-Control')).toBe('no-store');
        const html = await response?.text();
        expect(html).toContain('<form id="gate">');
        expect(html).not.toContain('not valid');
        expect(response?.headers.getSetCookie()).toHaveLength(0);
    });

    test('rejects a wrong key and clears its cookie', async () => {
        const response = visit('wrong');

        expect(response?.status).toBe(401);
        expect(await response?.text()).toContain('not valid');
        expect(response?.headers.getSetCookie().join()).toMatch(/firefly_dev_key=;/);
    });

    test('keeps everyone out when FIREFLY_DEV_KEY is missing', () => {
        internal.FIREFLY_DEV_KEY = undefined;
        expect(visit('anything')?.status).toBe(401);
    });
});
