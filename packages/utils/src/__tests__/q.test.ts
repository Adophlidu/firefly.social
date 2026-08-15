import { describe, expect, test } from 'vitest';

import { q, qAll, qAny, qs, qsAll } from '../q';

interface MetaEntry {
    name?: string;
    property?: string;
    content: string;
}

function fakeElement(entry: MetaEntry) {
    return {
        getAttribute: (attr: 'content') => (attr === 'content' ? entry.content : null),
    } as unknown as Element;
}

/** Minimal Document stand-in supporting only the selector shapes q.ts issues. */
function setup(entries: MetaEntry[]) {
    function matches(entry: MetaEntry, selector: string) {
        const exact = /^(?:meta)?\[?(name|property)="([^"]+)"\]?$/.exec(selector);
        if (exact) return entry[exact[1] as 'name' | 'property'] === exact[2];

        const prefix = /^(?:meta)?\[?(name|property)\^="([^"]+)"\]?$/.exec(selector);
        if (prefix) return (entry[prefix[1] as 'name' | 'property'] ?? '').startsWith(prefix[2]);

        return false;
    }

    function matchesAny(entry: MetaEntry, selector: string) {
        return selector.split(',').some((part) => matches(entry, part.trim()));
    }

    return {
        querySelector: (selector: string) => {
            const found = entries.find((entry) => matchesAny(entry, selector));
            return found ? fakeElement(found) : null;
        },
        querySelectorAll: (selector: string) => {
            return entries.filter((entry) => matchesAny(entry, selector)).map(fakeElement);
        },
    } as unknown as Document;
}

describe('q', () => {
    test('finds a meta tag by name', () => {
        const document = setup([{ name: 'og:title', content: 'hello' }]);
        expect(q(document, 'og:title')?.getAttribute('content')).toBe('hello');
    });

    test('finds a meta tag by property', () => {
        const document = setup([{ property: 'og:title', content: 'hello' }]);
        expect(q(document, 'og:title')?.getAttribute('content')).toBe('hello');
    });

    test('returns null when not found', () => {
        const document = setup([{ name: 'og:title', content: 'hello' }]);
        expect(q(document, 'missing')).toBeNull();
    });
});

describe('qAny', () => {
    test('finds the first matching name among candidates', () => {
        const document = setup([{ name: 'og:image', content: 'pic.png' }]);
        expect(qAny(document, ['missing', 'og:image'])?.getAttribute('content')).toBe('pic.png');
    });
});

describe('qAll', () => {
    test('finds all meta tags by name', () => {
        const document = setup([
            { name: 'tag', content: 'a' },
            { name: 'tag', content: 'b' },
        ]);
        expect(qAll(document, 'tag').length).toBe(2);
    });

    test('falls back to property when name has no matches', () => {
        const document = setup([{ property: 'tag', content: 'a' }]);
        expect(qAll(document, 'tag').length).toBe(1);
    });
});

describe('qs / qsAll', () => {
    test('matches names starting with the prefix', () => {
        const document = setup([{ name: 'twitter:image', content: 'pic.png' }]);
        expect(qs(document, 'twitter:')?.getAttribute('content')).toBe('pic.png');
        expect(qsAll(document, 'twitter:').length).toBe(1);
    });
});
