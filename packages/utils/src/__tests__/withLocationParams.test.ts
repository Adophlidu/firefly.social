import { afterEach, describe, expect, it, vi } from 'vitest';

import { withLocationParams } from '../withLocationParams';

function setLocation(href: string) {
    vi.stubGlobal('location', new URL(href));
}

describe('withLocationParams', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('copies a whitelisted param from the current URL onto a relative pathname', () => {
        setLocation('https://firefly.social/events?agent=firefly_app');

        expect(withLocationParams('/event/prediction-campaign-5', ['agent'])).toBe(
            'https://firefly.social/event/prediction-campaign-5?agent=firefly_app',
        );
    });

    it('copies multiple whitelisted params when present', () => {
        setLocation('https://firefly.social/events?agent=firefly_app&locale=ja-JP');

        expect(withLocationParams('/event/x', ['agent', 'locale'])).toBe(
            'https://firefly.social/event/x?agent=firefly_app&locale=ja-JP',
        );
    });

    it('ignores params not in the whitelist', () => {
        setLocation('https://firefly.social/events?agent=firefly_app&ref=push&utm_source=email');

        expect(withLocationParams('/event/x', ['agent'])).toBe('https://firefly.social/event/x?agent=firefly_app');
    });

    it('merges onto an absolute URL, preserving its own query string', () => {
        setLocation('https://firefly.social/events?agent=firefly_app');

        expect(withLocationParams('https://firefly.social/event/x?foo=bar', ['agent'])).toBe(
            'https://firefly.social/event/x?foo=bar&agent=firefly_app',
        );
    });

    it('does not overwrite a whitelisted param the target URL already has', () => {
        setLocation('https://firefly.social/events?agent=firefly_app');

        expect(withLocationParams('/event/x?agent=browser', ['agent'])).toBe(
            'https://firefly.social/event/x?agent=browser',
        );
    });

    it('is a no-op when none of the whitelisted params are present on the current URL', () => {
        setLocation('https://firefly.social/events?ref=push');

        expect(withLocationParams('/event/prediction-campaign-5', ['agent', 'locale'])).toBe(
            '/event/prediction-campaign-5',
        );
    });

    it('is a no-op for an unparsable target', () => {
        setLocation('https://firefly.social/events?agent=firefly_app');

        expect(withLocationParams('not a url', ['agent'])).toBe('not a url');
    });

    it('is a no-op with an empty paramKeys list', () => {
        setLocation('https://firefly.social/events?agent=firefly_app');

        expect(withLocationParams('/event/x', [])).toBe('/event/x');
    });
});
