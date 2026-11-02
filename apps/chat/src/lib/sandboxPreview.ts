import {
    isAllowedSandboxPreviewUrl,
    sandboxPreviewFileName,
    type SandboxPreviewKind,
    sandboxPreviewKind,
    sandboxPreviewOpensInPane,
    sandboxPreviewPageName,
} from '@dimensiondev/ui/sandboxPreview';

export {
    isAllowedSandboxPreviewUrl,
    sandboxPreviewFileName,
    sandboxPreviewKind,
    sandboxPreviewOpensInPane,
    sandboxPreviewPageName,
};

interface PreviewPart {
    readonly type: string;
    readonly state?: string;
    readonly toolName?: string;
    readonly toolCallId?: string;
    readonly output?: unknown;
}

const URL_PATTERN = /^https?:\/\/\S+$/;
const UNIX_SECONDS_THRESHOLD = 1e12;

export interface SandboxPreview {
    url: string;
    /** Epoch ms when the sandbox session stops. Null if the tool did not send one. */
    expiresAt: number | null;
    title?: string;
    kind?: SandboxPreviewKind;
}

function asPreviewUrl(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    // Agent output is untrusted; only sandbox hosts may become a preview card / open target.
    if (!URL_PATTERN.test(trimmed) || !isAllowedSandboxPreviewUrl(trimmed)) return null;
    return trimmed;
}

function parseExpiresAt(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        return value < UNIX_SECONDS_THRESHOLD ? value * 1000 : value;
    }
    if (typeof value === 'string') {
        const parsed = Date.parse(value);
        return Number.isNaN(parsed) ? null : parsed;
    }
    return null;
}

export function isSandboxPreviewGone(status: number, vercelError?: string | null): boolean {
    if (status === 410 || status === 404) return true;
    return vercelError === 'SANDBOX_STOPPED' || vercelError === 'SNAPSHOT_NOT_FOUND';
}

export function isSandboxPreviewExpired(preview: SandboxPreview, now = Date.now()): boolean {
    return preview.expiresAt !== null && now >= preview.expiresAt;
}

/**
 * The `sandbox_preview` tool's real output shape is defined by the agent
 * backend (outside this repo) and untyped at the eve client level
 * (`EveDynamicToolPart.output: unknown`). Detected generically: the tool
 * name matches and the output is either a bare URL string or an object
 * carrying a string `url` field — plus optional `expiresAt` / `expired`.
 */
export function extractSandboxPreview(toolName: string, output: unknown): SandboxPreview | null {
    if (toolName !== 'sandbox_preview') return null;

    const direct = asPreviewUrl(output);
    if (direct) return { url: direct, expiresAt: null };

    if (output === undefined || output === null || typeof output !== 'object') return null;
    const record = output as { url?: unknown; expiresAt?: unknown; expires_at?: unknown; expired?: unknown };
    const url = asPreviewUrl(record.url);
    if (!url) return null;

    if (record.expired === true) return { url, expiresAt: 0 };
    return { url, expiresAt: parseExpiresAt(record.expiresAt ?? record.expires_at) };
}

/** Last successful sandbox preview in stream order, if any. */
export function latestSandboxPreview<T extends PreviewPart>(parts: Iterable<T>): SandboxPreview | null {
    let found: SandboxPreview | null = null;
    for (const part of parts) {
        if (part.type !== 'dynamic-tool' || part.state !== 'output-available' || !part.toolName) continue;
        const preview = extractSandboxPreview(part.toolName, part.output);
        if (preview) found = preview;
    }

    return found;
}

/** Thread-order unique sandbox previews, first occurrence kept. */
export function collectSandboxPreviews<T extends PreviewPart>(
    messages: Iterable<{ readonly parts: Iterable<T> }>,
): SandboxPreview[] {
    const found: SandboxPreview[] = [];
    const seen = new Set<string>();
    for (const message of messages) {
        for (const part of message.parts) {
            if (part.type !== 'dynamic-tool' || part.state !== 'output-available' || !part.toolName) continue;
            const preview = extractSandboxPreview(part.toolName, part.output);
            if (!preview || seen.has(preview.url)) continue;
            seen.add(preview.url);
            found.push(preview);
        }
    }

    return found;
}

/** Id of the first message whose sandbox previews include `url`. */
export function findSandboxPreviewMessageId<T extends PreviewPart>(
    messages: Iterable<{ readonly id: string; readonly parts: Iterable<T> }>,
    url: string,
): string | null {
    for (const message of messages) {
        if (collectSandboxPreviews([message]).some((preview) => preview.url === url)) return message.id;
    }

    return null;
}

export function sandboxPreviewContentType(url: string, fromResponse?: string | null): string {
    switch (sandboxPreviewKind(url)) {
        case 'pdf':
            return 'application/pdf';
        case 'markdown':
            return 'text/markdown; charset=utf-8';
        default:
            return fromResponse || 'text/html; charset=utf-8';
    }
}

/** Titles of the file lists that `python -m http.server`, `serve`, nginx and Apache generate for a folder. */
const DIRECTORY_LISTING_TITLE = /<title>\s*(?:Directory listing for|Index of|Files within)\s/i;

export function isDirectoryListingHtml(html: string): boolean {
    return DIRECTORY_LISTING_TITLE.test(html);
}

/** True when the URL names a folder (the root included), which the server may answer with a file list. */
export function sandboxPreviewMayBeDirectory(url: string): boolean {
    try {
        const segment = new URL(url).pathname.replace(/\/+$/, '').split('/').pop() ?? '';
        return !segment.includes('.');
    } catch {
        return false;
    }
}

/** Settled `write_file` call ids in thread order — changes when the agent saves a file. */
export function collectFileWriteSignature<T extends PreviewPart>(
    messages: Iterable<{ readonly parts: Iterable<T> }>,
): string {
    const ids: string[] = [];
    for (const message of messages) {
        for (const part of message.parts) {
            if (part.type !== 'dynamic-tool' || part.toolName !== 'write_file') continue;
            if (part.state !== 'output-available' || !part.toolCallId) continue;
            ids.push(part.toolCallId);
        }
    }

    return ids.join('\n');
}
