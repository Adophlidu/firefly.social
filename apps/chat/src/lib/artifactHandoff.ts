import type { Artifact } from '#/lib/artifacts.js';

/** A library file handed to a new chat's composer ("Ask Firefly AI" on the Artifacts page). */
export interface ArtifactAttachmentRef {
    readonly artifactId: string;
    readonly version: number;
    readonly filename: string;
    readonly mediaType: string;
}

export function toArtifactAttachmentRef(artifact: Artifact): ArtifactAttachmentRef {
    return {
        artifactId: artifact.artifactId,
        version: artifact.latestVersion,
        filename: artifact.filename,
        mediaType: artifact.mediaType,
    };
}

/** Validates a ref that crossed the iframe bridge. */
export function parseArtifactAttachmentRef(value: unknown): ArtifactAttachmentRef | null {
    if (typeof value !== 'object' || value === null) return null;
    const ref = value as Record<string, unknown>;
    if (typeof ref.artifactId !== 'string' || !/^[\w-]{1,64}$/.test(ref.artifactId)) return null;
    if (typeof ref.version !== 'number' || !Number.isInteger(ref.version) || ref.version < 1) return null;
    if (typeof ref.filename !== 'string' || !ref.filename) return null;
    if (typeof ref.mediaType !== 'string' || !ref.mediaType) return null;
    return { artifactId: ref.artifactId, version: ref.version, filename: ref.filename, mediaType: ref.mediaType };
}

// Standalone loads have no host to carry the handoff; a client-side navigation keeps this module alive.
let pending: ArtifactAttachmentRef | null = null;

export function setPendingArtifactAttachment(ref: ArtifactAttachmentRef) {
    pending = ref;
}

/** Read and clear in one step, so the file is attached at most once. */
export function takePendingArtifactAttachment(): ArtifactAttachmentRef | null {
    const ref = pending;
    pending = null;
    return ref;
}
