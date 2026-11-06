import { describe, expect, it } from 'vitest';

import type { Artifact } from '#/lib/artifacts.js';
import {
    formatArtifactCardDate,
    isAgentGeneratedArtifact,
    RECENT_ARTIFACT_COUNT,
    recentAgentArtifacts,
} from '#/lib/recentArtifacts.js';

function artifact(overrides: Partial<Artifact>): Artifact {
    return {
        artifactId: 'a',
        title: 'A',
        source: 'agent',
        kind: 'html',
        mediaType: 'text/html',
        filename: 'a.html',
        sizeBytes: 1,
        latestVersion: 1,
        sessionId: null,
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-01T00:00:00Z',
        ...overrides,
    };
}

describe('isAgentGeneratedArtifact', () => {
    it('keeps agent files and drops uploads plus unknown sources', () => {
        expect(isAgentGeneratedArtifact({ source: 'agent' })).toBe(true);
        expect(isAgentGeneratedArtifact({ source: 'chat' })).toBe(false);
        expect(isAgentGeneratedArtifact({ source: 'library' })).toBe(false);
        expect(isAgentGeneratedArtifact({ source: 'future-upload' })).toBe(false);
    });
});

describe('recentAgentArtifacts', () => {
    it('keeps agent files in library order and caps the strip', () => {
        const rows = [
            artifact({ artifactId: 'upload', source: 'chat' }),
            artifact({ artifactId: 'a1' }),
            artifact({ artifactId: 'library', source: 'library' }),
            artifact({ artifactId: 'a2' }),
            artifact({ artifactId: 'a3' }),
            artifact({ artifactId: 'a4' }),
        ];
        expect(recentAgentArtifacts(rows).map((item) => item.artifactId)).toEqual(['a1', 'a2', 'a3']);
        expect(RECENT_ARTIFACT_COUNT).toBe(3);
    });
});

describe('formatArtifactCardDate', () => {
    const now = new Date(2026, 10, 6, 15, 42).getTime();

    it('names today and yesterday, then a calendar date', () => {
        expect(formatArtifactCardDate(new Date(2026, 10, 6, 9, 0).toISOString(), { now })).toBe('Today');
        expect(formatArtifactCardDate(new Date(2026, 10, 5, 21, 0).toISOString(), { now })).toBe('Yesterday');
        expect(formatArtifactCardDate(new Date(2026, 9, 28, 12, 0).toISOString(), { now })).toBe('Oct 28');
        expect(formatArtifactCardDate(new Date(2026, 9, 22, 12, 0).toISOString(), { now })).toBe('Oct 22');
        expect(formatArtifactCardDate(new Date(2025, 9, 22, 12, 0).toISOString(), { now })).toBe('Oct 22, 2025');
    });

    it('localizes the relative days', () => {
        expect(formatArtifactCardDate(new Date(2026, 10, 6, 9, 0).toISOString(), { locale: 'zh-Hans', now })).toBe(
            '今天',
        );
        expect(formatArtifactCardDate(new Date(2026, 10, 5, 9, 0).toISOString(), { locale: 'zh-Hans', now })).toBe(
            '昨天',
        );
    });

    it('returns nothing for a bad timestamp', () => {
        expect(formatArtifactCardDate('not-a-date', { now })).toBe('');
    });
});
