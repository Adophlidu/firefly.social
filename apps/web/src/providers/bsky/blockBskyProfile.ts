import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';

export async function blockBskyProfile(profileId: string, signal?: AbortSignal): Promise<boolean> {
    const session = bskySessionHolder.sessionRequired;
    await bskySessionHolder.agent.app.bsky.graph.block.create(
        { repo: session.did },
        {
            $type: 'app.bsky.graph.block',
            subject: profileId,
            createdAt: new Date().toISOString(),
        },
    );
    return true;
}
