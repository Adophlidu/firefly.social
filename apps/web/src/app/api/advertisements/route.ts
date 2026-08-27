import { getAdvertisements } from '#/components/Advertisement/getAdvertisements.js';

export async function GET() {
    return Response.json(await getAdvertisements(), {
        headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=60' },
    });
}
