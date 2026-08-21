import { describe, expect, it } from 'vitest';

import { parseFileDiff } from '#/lib/parseFileDiff.js';

describe('parseFileDiff', () => {
    it('returns null when there is no diff information', () => {
        expect(parseFileDiff({ filePath: 'a.ts', content: 'x' }, { existed: true, path: 'a.ts' })).toBeNull();
        expect(parseFileDiff(undefined, undefined)).toBeNull();
    });

    it('reads numeric addition and deletion fields', () => {
        expect(parseFileDiff({}, { existed: true, path: 'a.ts', additions: 12, deletions: 3 })).toEqual({
            additions: 12,
            deletions: 3,
        });
        expect(parseFileDiff({}, { added: 4, removed: 0 })).toEqual({ additions: 4, deletions: 0 });
        expect(parseFileDiff({}, { diff: { additions: 1, deletions: 2 } })).toEqual({ additions: 1, deletions: 2 });
    });

    it('counts a unified diff string', () => {
        expect(
            parseFileDiff(
                {},
                {
                    patch: ['--- a/a.ts', '+++ b/a.ts', '@@ -1,2 +1,3 @@', '-old', '+new', '+extra', ' keep'].join(
                        '\n',
                    ),
                },
            ),
        ).toEqual({ additions: 2, deletions: 1 });
    });

    it('treats a newly created file as additions from the written content', () => {
        expect(
            parseFileDiff({ filePath: 'a.ts', content: 'one\ntwo\nthree' }, { existed: false, path: 'a.ts' }),
        ).toEqual({ additions: 3, deletions: 0 });
    });

    it('ignores a zero-zero stat', () => {
        expect(parseFileDiff({}, { additions: 0, deletions: 0 })).toBeNull();
    });
});
