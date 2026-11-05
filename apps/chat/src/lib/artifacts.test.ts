import { describe, expect, it } from 'vitest';

import { parseArtifactAttachmentRef } from '#/lib/artifactHandoff.js';
import {
    type Artifact,
    artifactContentUrl,
    artifactOpensInTab,
    artifactPreviewKind,
    isAcceptedArtifactFile,
    parsePinnedArtifactContentUrl,
    sortArtifacts,
} from '#/lib/artifacts.js';

function artifact(overrides: Partial<Artifact>): Artifact {
    return {
        artifactId: 'a',
        title: 'A',
        source: 'chat',
        kind: 'text',
        mediaType: 'text/plain',
        filename: 'a.txt',
        sizeBytes: 1,
        latestVersion: 1,
        sessionId: null,
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-01T00:00:00Z',
        ...overrides,
    };
}

describe('isAcceptedArtifactFile', () => {
    it('takes what the library stores, by extension', () => {
        expect(isAcceptedArtifactFile('Report.PDF')).toBe(true);
        expect(isAcceptedArtifactFile('q3.xlsx')).toBe(true);
        expect(isAcceptedArtifactFile('page.htm')).toBe(true);
        expect(isAcceptedArtifactFile('old.doc')).toBe(false);
        expect(isAcceptedArtifactFile('config.yaml')).toBe(false);
        expect(isAcceptedArtifactFile('Makefile')).toBe(false);
    });
});

describe('artifactContentUrl', () => {
    it('pins a version when given one', () => {
        expect(artifactContentUrl('abc', 2)).toMatch(/\/api\/artifacts\/abc\/content\?version=2$/);
        expect(artifactContentUrl('abc')).toMatch(/\/api\/artifacts\/abc\/content$/);
    });
});

describe('artifactPreviewKind', () => {
    it('renders html as a page and leaves office files to download', () => {
        expect(artifactPreviewKind(artifact({ kind: 'html', mediaType: 'text/html', filename: 'a.html' }))).toBe(
            'html',
        );
        expect(artifactPreviewKind(artifact({ kind: 'image', mediaType: 'image/svg+xml', filename: 'a.svg' }))).toBe(
            'image',
        );
        expect(artifactPreviewKind(artifact({ kind: 'data', mediaType: 'application/json', filename: 'a.json' }))).toBe(
            'text',
        );
        expect(
            artifactPreviewKind(
                artifact({
                    kind: 'spreadsheet',
                    mediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    filename: 'q3.xlsx',
                }),
            ),
        ).toBeNull();
    });
});

describe('artifactOpensInTab', () => {
    it('only opens types that cannot run script on this origin', () => {
        expect(artifactOpensInTab('application/pdf')).toBe(true);
        expect(artifactOpensInTab('image/png')).toBe(true);
        expect(artifactOpensInTab('image/svg+xml')).toBe(false);
        expect(artifactOpensInTab('text/html')).toBe(false);
    });
});

describe('sortArtifacts', () => {
    const rows = [
        artifact({ artifactId: '1', title: 'beta', createdAt: '2026-11-02T00:00:00Z' }),
        artifact({ artifactId: '2', title: 'Alpha', createdAt: '2026-11-03T00:00:00Z' }),
        artifact({ artifactId: '3', title: 'item 10', createdAt: '2026-11-01T00:00:00Z' }),
        artifact({ artifactId: '4', title: 'item 9', createdAt: '2026-10-01T00:00:00Z' }),
    ];

    it('keeps the server order for last updated', () => {
        expect(sortArtifacts(rows, 'updated').map((row) => row.artifactId)).toEqual(['1', '2', '3', '4']);
    });

    it('sorts by creation, newest first', () => {
        expect(sortArtifacts(rows, 'created').map((row) => row.artifactId)).toEqual(['2', '1', '3', '4']);
    });

    it('sorts by name, case-insensitive and numeric-aware', () => {
        expect(sortArtifacts(rows, 'name', 'en').map((row) => row.title)).toEqual([
            'Alpha',
            'beta',
            'item 9',
            'item 10',
        ]);
    });
});

describe('parseArtifactAttachmentRef', () => {
    it('accepts a well-formed ref and rejects anything else', () => {
        const ref = { artifactId: 'q1Zr_abc', version: 2, filename: 'q3.xlsx', mediaType: 'application/x' };
        expect(parseArtifactAttachmentRef(ref)).toEqual(ref);
        expect(parseArtifactAttachmentRef({ ...ref, version: 0 })).toBeNull();
        expect(parseArtifactAttachmentRef({ ...ref, artifactId: '../x' })).toBeNull();
        expect(parseArtifactAttachmentRef({ ...ref, filename: '' })).toBeNull();
        expect(parseArtifactAttachmentRef('x')).toBeNull();
    });
});

describe('parsePinnedArtifactContentUrl', () => {
    it('reads a pinned content URL on the agent host only', () => {
        expect(parsePinnedArtifactContentUrl(artifactContentUrl('q1Zr_a', 3))).toEqual({
            artifactId: 'q1Zr_a',
            version: 3,
        });
        expect(parsePinnedArtifactContentUrl(artifactContentUrl('q1Zr_a'))).toBeNull();
        expect(parsePinnedArtifactContentUrl('https://evil.example/api/artifacts/a/content?version=1')).toBeNull();
        expect(parsePinnedArtifactContentUrl('data:image/png;base64,AA==')).toBeNull();
    });
});
