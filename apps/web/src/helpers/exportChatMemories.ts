import { buildZipArchive } from '#/helpers/buildZipArchive.js';
import type { ChatMemory } from '#/providers/firefly/agent/ChatMemoriesApi.js';

export interface MemoryExportEntry {
    readonly path: string;
    readonly content: string;
}

/** Safe single path segment for zip member names (no separators / traversal). */
function sanitizePathSegment(value: string): string {
    const cleaned = value
        .trim()
        .replace(/[/\\]+/g, '_')
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
        .replace(/^\.+/, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '');
    return cleaned || 'untitled';
}

/** `{category}/{tag}/{key}.md`, or `{category}/{key}.md` when untagged. */
export function memoryExportPath(memory: ChatMemory): string {
    const category = sanitizePathSegment(memory.category);
    const key = sanitizePathSegment(memory.key);
    if (memory.tag === null) return `${category}/${key}.md`;
    return `${category}/${sanitizePathSegment(memory.tag)}/${key}.md`;
}

/** Markdown body for one memory file (value only; path carries category/tag/key). */
export function memoryExportMarkdown(memory: ChatMemory): string {
    return `${memory.value.trimEnd()}\n`;
}

/**
 * One zip member per memory. Duplicate paths get a numeric suffix so every
 * key still lands in the archive.
 */
export function buildMemoryExportEntries(memories: readonly ChatMemory[]): MemoryExportEntry[] {
    const used = new Map<string, number>();
    const entries: MemoryExportEntry[] = [];

    for (const memory of memories) {
        const base = memoryExportPath(memory);
        const count = used.get(base) ?? 0;
        used.set(base, count + 1);
        const path = count === 0 ? base : base.replace(/\.md$/i, `-${count + 1}.md`);
        entries.push({ path, content: memoryExportMarkdown(memory) });
    }

    return entries;
}

export function buildChatMemoriesZip(memories: readonly ChatMemory[]): Blob {
    const encoder = new TextEncoder();
    const bytes = buildZipArchive(
        buildMemoryExportEntries(memories).map((entry) => ({
            path: entry.path,
            content: encoder.encode(entry.content),
        })),
    );
    // Copy into a fresh ArrayBuffer so BlobPart accepts it under TS 7's
    // ArrayBufferLike narrowing (SharedArrayBuffer is not a BlobPart).
    return new Blob([bytes.slice().buffer], { type: 'application/zip' });
}

function memoryExportFilename(now = new Date()): string {
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `firefly-memory-${yyyy}-${mm}-${dd}.zip`;
}

/** Triggers a browser download of the memories zip. */
export function downloadChatMemoriesZip(memories: readonly ChatMemory[]): void {
    if (memories.length === 0) return;

    const blob = buildChatMemoriesZip(memories);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = memoryExportFilename();
    anchor.rel = 'noopener';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}
