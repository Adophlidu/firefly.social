export const SANDBOX_PREVIEW_HOST_SUFFIX = '.vercel.run';

export const SANDBOX_PREVIEW_KINDS = ['html', 'pdf', 'markdown', 'external'] as const;

export type SandboxPreviewKind = (typeof SANDBOX_PREVIEW_KINDS)[number];

export interface SandboxPreviewPayload {
    url: string;
    kind: SandboxPreviewKind;
    title?: string;
    ref?: string;
}

export function isAllowedSandboxPreviewUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' && parsed.hostname.endsWith(SANDBOX_PREVIEW_HOST_SUFFIX);
    } catch {
        return false;
    }
}

export function isSandboxPreviewKind(value: unknown): value is SandboxPreviewKind {
    return value === 'html' || value === 'pdf' || value === 'markdown' || value === 'external';
}

/**
 * Display name for the preview card. Null at `/` or `index.html` so the UI
 * can localize "Index".
 */
export function sandboxPreviewPageName(url: string): string | null {
    try {
        const parsed = new URL(url);
        const segment = parsed.pathname.replace(/\/+$/, '').split('/').pop() ?? '';
        if (!segment || /^index\.html?$/i.test(segment)) return null;
        return decodeURIComponent(segment);
    } catch {
        return null;
    }
}

const FILE_EXT = /\.[a-z0-9]+$/i;

/** Safe download filename. Roots become `index.html` unless a display title is given. */
export function sandboxPreviewFileName(url: string, title = 'index.html'): string {
    const fromPath = sandboxPreviewPageName(url);
    const base = fromPath ?? title;
    const withExt = FILE_EXT.test(base) ? base : `${base}.html`;
    return withExt.replace(/["\\\r\n]/g, '_') || 'index.html';
}

/** Classify a sandbox URL by pathname so the host pane can pick a renderer. */
export function sandboxPreviewKind(url: string): SandboxPreviewKind {
    try {
        const segment = (new URL(url).pathname.replace(/\/+$/, '').split('/').pop() ?? '').toLowerCase();
        if (!segment.includes('.')) return 'html';
        if (segment.endsWith('.pdf')) return 'pdf';
        if (segment.endsWith('.md') || segment.endsWith('.markdown')) return 'markdown';
        if (segment.endsWith('.html') || segment.endsWith('.htm')) return 'html';
        return 'external';
    } catch {
        return 'html';
    }
}

export function sandboxPreviewOpensInPane(kind: SandboxPreviewKind): boolean {
    return kind !== 'external';
}

export function parseSandboxPreviewPayload(payload: Record<string, unknown>): SandboxPreviewPayload | null {
    const { url, kind, title, ref } = payload;
    if (typeof url !== 'string' || !isAllowedSandboxPreviewUrl(url)) return null;
    if (!isSandboxPreviewKind(kind)) return null;
    return {
        url,
        kind,
        title: typeof title === 'string' && title ? title : undefined,
        ref: typeof ref === 'string' && ref ? ref : undefined,
    };
}
