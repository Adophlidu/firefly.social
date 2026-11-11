import type { ArtifactFileRef } from '#/lib/artifacts.js';

/** One file the agent's `save_artifact` tool stored, pinned to the version that call wrote. */
export interface SavedArtifact extends ArtifactFileRef {
    readonly sizeBytes: number;
}

interface ToolPartLike {
    readonly type: string;
    readonly state?: string;
    readonly toolName?: string;
    readonly output?: unknown;
}

function nonEmptyString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/** Reads a `save_artifact` result: `{ artifactId, version, created, title, kind, filename, mediaType, sizeBytes }`. */
export function parseSavedArtifact(output: unknown): SavedArtifact | null {
    if (output === null || typeof output !== 'object' || Array.isArray(output)) return null;
    const record = output as Record<string, unknown>;
    const artifactId = nonEmptyString(record.artifactId);
    const filename = nonEmptyString(record.filename);
    const version = record.version;
    if (!artifactId || !filename || typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
        return null;
    }
    return {
        artifactId,
        latestVersion: version,
        filename,
        title: nonEmptyString(record.title) ?? filename,
        kind: nonEmptyString(record.kind) ?? 'other',
        mediaType: nonEmptyString(record.mediaType) ?? 'application/octet-stream',
        sizeBytes: typeof record.sizeBytes === 'number' && record.sizeBytes >= 0 ? record.sizeBytes : 0,
    };
}

/** Files saved in these parts, in call order; a later save of the same file replaces the earlier card. */
export function collectSavedArtifacts(parts: Iterable<ToolPartLike>): SavedArtifact[] {
    const byId = new Map<string, SavedArtifact>();
    for (const part of parts) {
        if (part.type !== 'dynamic-tool' || part.toolName !== 'save_artifact' || part.state !== 'output-available') {
            continue;
        }
        const saved = parseSavedArtifact(part.output);
        if (!saved) continue;
        byId.delete(saved.artifactId);
        byId.set(saved.artifactId, saved);
    }
    return [...byId.values()];
}
