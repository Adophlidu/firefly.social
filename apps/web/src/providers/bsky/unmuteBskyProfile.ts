import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';

export async function unmuteBskyProfile(profileId: string, signal?: AbortSignal): Promise<boolean> {
    await bskySessionHolder.agent.app.bsky.graph.unmuteActor({ actor: profileId }, { signal });
    return true;
}
