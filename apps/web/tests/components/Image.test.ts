/// @vitest-environment jsdom

// FW-7986: when an image's whole fallback chain fails — including the fallback
// graphic itself — Image.tsx must render `resource.src` directly with no
// `?? fallbackUrl` bypass, so a known-failing fallback URL is never written back
// into <img src>. Previously that bypass re-requested /image/fallback-*.png on
// every broken image, producing a 429 storm. The shared resourceFailureTracker
// records a failed URL permanently, and useResourceFallback revives a cache-safe
// succeeded candidate before giving up — so once the fallback has failed, a
// second instance renders nothing (no re-request) rather than pausing on it.

import { FALLBACK_RECTANGLE_LIGHT } from '@dimensiondev/ui/fallbackImages';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Image } from '#/components/Image.js';

const FALLBACK_URL = FALLBACK_RECTANGLE_LIGHT;

// Light mode → resolveFallbackImageUrl('rectangle') returns the light fallback.
vi.mock('#/hooks/useIsDarkMode.js', () => ({
    useIsDarkMode: () => false,
}));

// Render the real Image.tsx chain logic against a plain <img>, stripping the
// next/image-only props that have no DOM meaning.
vi.mock('#/esm/Image.js', () => ({
    Image: ({ priority: _priority, unoptimized: _unoptimized, loading: _loading, ...rest }: Record<string, unknown>) =>
        createElement('img', rest),
}));

afterEach(cleanup);

describe('Image', () => {
    test('does not restore the loading animation when a loaded source mounts again', () => {
        const src = 'https://loaded-image.test/image.png';
        const first = render(createElement(Image, { src, alt: '', fallback: false }));
        const firstImg = first.container.querySelector('img')!;

        expect(firstImg.classList.contains('animate-pulse')).toBe(true);
        fireEvent.load(firstImg);
        expect(firstImg.classList.contains('animate-pulse')).toBe(false);
        first.unmount();

        const second = render(createElement(Image, { src, alt: '', fallback: false }));
        expect(second.container.querySelector('img')!.classList.contains('animate-pulse')).toBe(false);
    });

    test('never re-requests the fallback once it has failed; renders nothing instead', () => {
        // 1) Drive the first instance through its whole chain until exhausted.
        const first = render(
            createElement(Image, { src: 'https://broken.test/a.png', alt: '', fallback: 'rectangle' }),
        );
        const firstImg = first.container.querySelector('img')!;

        // Primary candidate is tried first.
        expect(firstImg.getAttribute('src')).toBe('https://broken.test/a.png');

        // Primary errors → advance to the fallback graphic.
        fireEvent.error(firstImg);
        expect(firstImg.getAttribute('src')).toBe(FALLBACK_URL);

        // Fallback also errors → chain exhausted, no prior success → Image renders
        // nothing (no <img>). This records FALLBACK_URL permanently in the shared
        // failure tracker.
        fireEvent.error(firstImg);
        expect(first.container.querySelector('img')).toBeNull();

        // 2) A fresh instance now skips the known-failed fallback via the tracker
        //    (permanent skip → no retry): the primary is tried, then on error the
        //    chain is already exhausted → renders nothing, never pausing on the
        //    fallback URL.
        const second = render(
            createElement(Image, { src: 'https://broken.test/b.png', alt: '', fallback: 'rectangle' }),
        );
        const secondImg = second.container.querySelector('img')!;

        // Primary candidate is tried first; the fallback URL never appears.
        expect(secondImg.getAttribute('src')).toBe('https://broken.test/b.png');

        // Primary errors → fallback is permanently skipped → exhausted → nothing.
        fireEvent.error(secondImg);
        expect(second.container.querySelector('img')).toBeNull();
    });
});
