import type { PerpsRecapShareImageParams, PerpsShareImageParams } from '#/helpers/perpsShareImage.js';

/** Renders a perps share card (a position, or the weekly recap) on the server (`/api/perps/share-image`) and returns the PNG. */
export async function fetchPerpsShareImage(params: PerpsShareImageParams | PerpsRecapShareImageParams): Promise<Blob> {
    const response = await fetch('/api/perps/share-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
    });
    if (!response.ok) throw new Error(`Failed to render the share image: ${response.status}`);
    return response.blob();
}
