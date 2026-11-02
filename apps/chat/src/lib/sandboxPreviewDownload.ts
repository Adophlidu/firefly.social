import { readSandboxFileContent, sandboxPreviewProxyUrl, saveBlobAs } from '@dimensiondev/ui/sandboxFiles';

import { sandboxPreviewFileName } from '#/lib/sandboxPreview.js';

export type SandboxPreviewDownloadResult = 'ok' | 'expired';

/** Downloads the live file, or the copy kept in this browser once the sandbox is gone. */
export async function downloadSandboxPreview(url: string, title: string): Promise<SandboxPreviewDownloadResult> {
    const fileName = sandboxPreviewFileName(url, title);
    const response = await fetch(sandboxPreviewProxyUrl(url, 'download'));
    if (response.status === 410) {
        const saved = await readSandboxFileContent(url).catch(() => null);
        if (!saved) return 'expired';
        saveBlobAs(saved, fileName);
        return 'ok';
    }
    if (!response.ok) {
        throw new Error(`Failed to download preview: ${response.statusText}`);
    }

    saveBlobAs(await response.blob(), fileName);
    return 'ok';
}
