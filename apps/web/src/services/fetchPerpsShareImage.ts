import type { PerpsShareImageParams } from '#/helpers/perpsShareImage.js';

/** Renders the perps share card on the server (`/api/perps/share-image`) and returns the PNG. */
export async function fetchPerpsShareImage(params: PerpsShareImageParams): Promise<Blob> {
    const response = await fetch('/api/perps/share-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
    });
    if (!response.ok) throw new Error(`Failed to render the share image: ${response.status}`);
    return response.blob();
}
