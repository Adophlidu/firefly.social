import { resolveBracket } from '#/app/cs2/services/bracket/pandascore.js';

export const revalidate = 30;

export async function GET() {
    try {
        return Response.json(await resolveBracket());
    } catch (error) {
        console.error('[bracket] PandaScore resolve failed:', error);
        return Response.json(
            { error: 'Failed to load bracket' },
            { status: 503, headers: { 'Cache-Control': 'no-store' } },
        );
    }
}
