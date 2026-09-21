import { describe, expect, it } from 'vitest';

import { stripAgentParam } from '#/helpers/stripAgentParam.js';

describe('stripAgentParam', () => {
    it('removes agent from a relative link and keeps it relative', () => {
        expect(stripAgentParam('/event/token2049?agent=firefly_app')).toBe('/event/token2049');
    });

    it('removes agent from an absolute link', () => {
        expect(stripAgentParam('https://firefly.social/event/x?agent=firefly_app')).toBe(
            'https://firefly.social/event/x',
        );
    });

    it('keeps other params and the hash', () => {
        expect(stripAgentParam('/event/x?foo=bar&agent=firefly_app&baz=1#top')).toBe('/event/x?foo=bar&baz=1#top');
    });

    it('returns links without agent untouched', () => {
        expect(stripAgentParam('/mystery-box-iframe')).toBe('/mystery-box-iframe');
        expect(stripAgentParam('https://about.firefly.social/')).toBe('https://about.firefly.social/');
    });

    it('does not turn a protocol-relative link into a local path', () => {
        expect(stripAgentParam('//example.com/x?agent=firefly_app')).toBe('https://example.com/x');
    });
});
