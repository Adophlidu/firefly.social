import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';

export async function muteBskyProfile(profileId: string, signal?: AbortSignal): Promise<boolean> {
    await bskySessionHolder.agent.app.bsky.graph.muteActor({ actor: profileId }, { signal });
    return true;
}
