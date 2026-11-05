/**
 * Previews of files the user attached in chat. The chat iframe sends the
 * attachment's blob URL to the host media viewer, which renders it by kind
 * and never as an HTML document on its origin: images in <img>, PDFs re-typed
 * to application/pdf, markdown and text read as text. `html` is only sent for
 * library artifacts and renders in an opaque-origin sandboxed frame.
 */
export const CHAT_FILE_PREVIEW_KINDS = ['image', 'pdf', 'markdown', 'text', 'html'] as const;

export type ChatFilePreviewKind = (typeof CHAT_FILE_PREVIEW_KINDS)[number];

const TEXT_MEDIA_TYPES = new Set([
    'application/json',
    'application/xml',
    'application/yaml',
    'application/x-yaml',
    'application/toml',
    'application/sql',
    'application/javascript',
    'application/typescript',
]);

const TEXT_EXTENSIONS = new Set([
    'txt',
    'log',
    'csv',
    'tsv',
    'json',
    'jsonc',
    'yaml',
    'yml',
    'toml',
    'xml',
    'ini',
    'env',
    'sql',
    'js',
    'mjs',
    'cjs',
    'ts',
    'tsx',
    'jsx',
    'css',
    'scss',
    'html',
    'htm',
    'py',
    'go',
    'rs',
    'java',
    'rb',
    'php',
    'c',
    'cc',
    'cpp',
    'h',
    'hpp',
    'cs',
    'kt',
    'swift',
    'sh',
    'bash',
    'zsh',
    'graphql',
    'vue',
    'svelte',
    'sol',
]);

function fileExtension(filename: string): string | null {
    const match = /\.([a-z0-9]+)$/i.exec(filename.trim());
    return match?.[1]?.toLowerCase() ?? null;
}

/** How the host viewer renders an attachment, or null when it has no in-browser preview. */
export function chatFilePreviewKind(mediaType: string, filename = ''): ChatFilePreviewKind | null {
    const type = mediaType.toLowerCase().split(';')[0]?.trim() ?? '';
    const ext = fileExtension(filename);
    if (type.startsWith('image/')) return 'image';
    if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
    if (type === 'text/markdown' || type === 'text/x-markdown' || ext === 'md' || ext === 'markdown') {
        return 'markdown';
    }
    if (type.startsWith('text/') || TEXT_MEDIA_TYPES.has(type) || (ext && TEXT_EXTENSIONS.has(ext))) return 'text';
    return null;
}

export function isChatFilePreviewKind(value: unknown): value is ChatFilePreviewKind {
    return (CHAT_FILE_PREVIEW_KINDS as readonly unknown[]).includes(value);
}

/** Only blob URLs minted on the host's own origin, i.e. by the same-origin chat iframe. */
export function isAllowedChatFileUrl(url: unknown, origin: string): url is string {
    if (typeof url !== 'string' || !origin || origin === 'null') return false;
    return url.startsWith(`blob:${origin}/`);
}
