import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';

export async function unblockBskyProfile(profileId: string, signal?: AbortSignal): Promise<boolean> {
    const session = bskySessionHolder.sessionRequired;
    const response = await bskySessionHolder.agent.getProfile({ actor: profileId }, { signal });
    const blockingUri = response.data.viewer?.blocking;
    if (!blockingUri) return true;

    const rkey = blockingUri.split('/').pop();
    if (!rkey) return true;

    await bskySessionHolder.agent.com.atproto.repo.deleteRecord(
        { repo: session.did, collection: 'app.bsky.graph.block', rkey },
        { signal },
    );
    return true;
}
