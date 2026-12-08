import { describe, expect, test } from 'vitest';

import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';

describe('isEventIframeShellPath', () => {
    test.each([
        '/event',
        '/event/lol-worlds',
        '/event/ti2026',
        '/event/some-campaign',
        '/firefly-hotpot',
        '/event/firefly-is-back',
    ])('treats %s as an iframe shell', (pathname) => {
        expect(isEventIframeShellPath(pathname)).toBe(true);
    });

    test.each(['/', '/events', '/eventful', '/posts', '/frame/x'])('keeps GA on %s', (pathname) => {
        expect(isEventIframeShellPath(pathname)).toBe(false);
    });
});
