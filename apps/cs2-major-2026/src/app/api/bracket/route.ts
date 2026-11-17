import { emptyBracket, resolveBracket } from '#/services/bracket/pandascore.js';

export const revalidate = 60;

export async function GET() {
    try {
        return Response.json(await resolveBracket());
    } catch (error) {
        console.error('[bracket] PandaScore resolve failed:', error);
        return Response.json(emptyBracket(), { headers: { 'Cache-Control': 'no-store' } });
    }
}
