import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { MusicIcon } from '@dimensiondev/icons/MusicIcon';
import { TableIcon } from '@dimensiondev/icons/TableIcon';
import { VideoIcon } from '@dimensiondev/icons/VideoIcon';

export type PreviewFileIcon =
    | 'html'
    | 'pdf'
    | 'markdown'
    | 'image'
    | 'video'
    | 'audio'
    | 'code'
    | 'table'
    | 'archive'
    | 'file';

export const PREVIEW_FILE_ICON = {
    html: GlobeIcon,
    pdf: DocumentIcon,
    markdown: DocumentTextIcon,
    image: ImageIcon,
    video: VideoIcon,
    audio: MusicIcon,
    code: CodeIcon,
    table: TableIcon,
    archive: ArchiveIcon,
    file: DocumentIcon,
} as const satisfies Record<PreviewFileIcon, typeof DocumentIcon>;

const IMAGE = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp', 'avif', 'tif', 'tiff']);
const VIDEO = new Set(['mp4', 'webm', 'mov', 'mkv', 'avi']);
const AUDIO = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac']);
const CODE = new Set([
    'js',
    'mjs',
    'cjs',
    'ts',
    'tsx',
    'jsx',
    'css',
    'scss',
    'less',
    'json',
    'jsonc',
    'yml',
    'yaml',
    'xml',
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
    'toml',
    'sql',
    'graphql',
    'vue',
    'svelte',
]);
const TABLE = new Set(['csv', 'tsv', 'xls', 'xlsx']);
const ARCHIVE = new Set(['zip', 'tar', 'gz', 'tgz', 'rar', '7z']);
const MARKDOWN = new Set(['md', 'markdown', 'mdx']);
const TEXT = new Set(['txt', 'log', 'rtf']);

export function previewFileExtension(name: string): string | null {
    const match = /\.([a-z0-9]+)$/i.exec(name.trim());
    return match?.[1]?.toLowerCase() ?? null;
}

/** Icon family for a preview card, keyed off the file name's last extension. */
export function previewFileIcon(title: string): PreviewFileIcon {
    const ext = previewFileExtension(title);
    if (!ext || ext === 'html' || ext === 'htm') return 'html';
    if (ext === 'pdf') return 'pdf';
    if (MARKDOWN.has(ext) || TEXT.has(ext)) return 'markdown';
    if (IMAGE.has(ext)) return 'image';
    if (VIDEO.has(ext)) return 'video';
    if (AUDIO.has(ext)) return 'audio';
    if (TABLE.has(ext)) return 'table';
    if (ARCHIVE.has(ext)) return 'archive';
    if (CODE.has(ext)) return 'code';
    return 'file';
}
