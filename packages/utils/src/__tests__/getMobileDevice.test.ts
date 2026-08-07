import { afterEach, describe, expect, it, vi } from 'vitest';

async function detect(userAgent: string, maxTouchPoints = 0) {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { userAgent, maxTouchPoints });
    vi.resetModules();
    const { getMobileDevice } = await import('../getMobileDevice');
    return getMobileDevice();
}

describe('getMobileDevice', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.resetModules();
    });

    it('detects iPhone', async () => {
        expect(await detect('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15')).toBe('iOS');
    });

    it('detects legacy iPad UA that still contains "iPad"', async () => {
        expect(await detect('Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X) AppleWebKit/605.1.15')).toBe('iOS');
    });

    it('detects iPadOS 13+ desktop-mode UA via touch-capable Mac fallback', async () => {
        // Since iPadOS 13, Safari's default UA reports "Macintosh" and drops "iPad".
        expect(
            await detect(
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
                5,
            ),
        ).toBe('iOS');
    });

    it('does not misdetect a real desktop Mac (no touch points) as iOS', async () => {
        expect(
            await detect(
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
                0,
            ),
        ).toBe('unknown');
    });

    it('detects Android', async () => {
        expect(await detect('Mozilla/5.0 (Linux; Android 13; Pixel 7)')).toBe('Android');
    });

    it('detects Windows Phone', async () => {
        expect(await detect('Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1)')).toBe('Windows Phone');
    });
});
