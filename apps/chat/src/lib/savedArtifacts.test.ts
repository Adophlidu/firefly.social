import { describe, expect, it } from 'vitest';

import { collectSavedArtifacts, parseSavedArtifact } from '#/lib/savedArtifacts.js';

const output = {
    artifactId: 'art-1',
    version: 2,
    created: true,
    title: 'BTC report',
    kind: 'html',
    filename: 'report.html',
    mediaType: 'text/html',
    sizeBytes: 2048,
};

function savePart(out: unknown, state = 'output-available') {
    return { type: 'dynamic-tool', toolName: 'save_artifact', state, output: out };
}

describe('parseSavedArtifact', () => {
    it('pins the card to the version the call saved', () => {
        expect(parseSavedArtifact(output)).toEqual({
            artifactId: 'art-1',
            latestVersion: 2,
            title: 'BTC report',
            kind: 'html',
            filename: 'report.html',
            mediaType: 'text/html',
            sizeBytes: 2048,
        });
    });

    it('falls back to the filename for a missing title', () => {
        expect(parseSavedArtifact({ ...output, title: '' })?.title).toBe('report.html');
    });

    it('rejects results without an id, filename or version', () => {
        expect(parseSavedArtifact(null)).toBeNull();
        expect(parseSavedArtifact('Saved as version 2')).toBeNull();
        expect(parseSavedArtifact({ ...output, artifactId: undefined })).toBeNull();
        expect(parseSavedArtifact({ ...output, filename: '' })).toBeNull();
        expect(parseSavedArtifact({ ...output, version: 0 })).toBeNull();
    });
});

describe('collectSavedArtifacts', () => {
    it('keeps finished save_artifact calls only', () => {
        const parts = [
            { type: 'text', text: 'hi' },
            { type: 'dynamic-tool', toolName: 'write_file', state: 'output-available', output },
            savePart(output, 'input-available'),
            savePart(output),
        ];
        expect(collectSavedArtifacts(parts).map((saved) => saved.artifactId)).toEqual(['art-1']);
    });

    it('shows one card per file, at its latest saved version and position', () => {
        const parts = [
            savePart({ ...output, version: 1 }),
            savePart({ ...output, artifactId: 'art-2', filename: 'data.csv' }),
            savePart({ ...output, version: 3 }),
        ];
        expect(collectSavedArtifacts(parts).map((saved) => [saved.artifactId, saved.latestVersion])).toEqual([
            ['art-2', 2],
            ['art-1', 3],
        ]);
    });
});
