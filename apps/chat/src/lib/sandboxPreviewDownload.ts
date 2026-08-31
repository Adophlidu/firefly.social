import { sandboxPreviewFileName } from '#/lib/sandboxPreview.js';

export type SandboxPreviewDownloadResult = 'ok' | 'expired';

export async function downloadSandboxPreview(url: string, title: string): Promise<SandboxPreviewDownloadResult> {
    const endpoint = `/chat-iframe/api/sandbox-preview?${new URLSearchParams({ url, download: '1' })}`;
    const response = await fetch(endpoint);
    if (response.status === 410) return 'expired';
    if (!response.ok) {
        throw new Error(`Failed to download preview: ${response.statusText}`);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = sandboxPreviewFileName(url, title);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
    return 'ok';
}
