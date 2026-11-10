import type { PolymarketShareImageParams } from '#/helpers/polymarketShareImage.js';

/** Renders the Polymarket share card on the server (`/api/polymarket/share-image`) and returns the PNG. */
export async function fetchPolymarketShareImage(params: PolymarketShareImageParams): Promise<Blob> {
    const response = await fetch('/api/polymarket/share-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
    });
    if (!response.ok) throw new Error(`Failed to render the share image: ${response.status}`);
    return response.blob();
}
