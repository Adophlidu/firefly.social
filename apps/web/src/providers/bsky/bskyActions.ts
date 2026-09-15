import { PostAtUri } from '#/providers/bsky/AtUri.js';
import { BskyType } from '#/providers/bsky/bskyEnums.js';
import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import { TID } from '#/providers/bsky/TID.js';

function agent(signal?: AbortSignal) {
    signal?.throwIfAborted();
    // Prevent an unauthenticated write from accidentally going to the public AppView.
    bskySessionHolder.sessionRequired;
    return bskySessionHolder.agent;
}

async function createRecord(collection: BskyType, record: Record<string, unknown>, signal?: AbortSignal) {
    const client = agent(signal);
    return client.com.atproto.repo.createRecord(
        {
            repo: client.assertDid,
            collection,
            rkey: TID.next().toString(),
            record: { ...record, $type: collection, createdAt: new Date().toISOString() },
        },
        { signal },
    );
}

async function deleteRecord(uri: string, collection: BskyType, signal?: AbortSignal) {
    const client = agent(signal);
    const match = /^at:\/\/([^/]+)\/([^/]+)\/([^/]+)$/.exec(uri);
    if (match?.[1] !== client.assertDid || match[2] !== collection) throw new Error('Invalid Bsky record URI');
    await client.com.atproto.repo.deleteRecord({ repo: client.assertDid, collection, rkey: match[3] }, { signal });
}

async function postMeta(postId: string, signal?: AbortSignal) {
    const uri = PostAtUri.fromId(postId).toUri();
    const { data } = await agent(signal).getPosts({ uris: [uri] }, { signal });
    const post = data.posts.find((post) => post.uri === uri);
    if (!post) throw new Error('Bsky post not found');
    return post;
}

export async function likeBskyPost(postId: string, signal?: AbortSignal): Promise<void> {
    const post = await postMeta(postId, signal);
    if (post.viewer?.like) return;
    await createRecord(BskyType.FeedLike, { subject: { uri: post.uri, cid: post.cid } }, signal);
}
export async function unlikeBskyPost(postId: string, signal?: AbortSignal): Promise<void> {
    const post = await postMeta(postId, signal);
    if (post.viewer?.like) await deleteRecord(post.viewer.like, BskyType.FeedLike, signal);
}
export async function mirrorBskyPost(postId: string, signal?: AbortSignal): Promise<string> {
    const post = await postMeta(postId, signal);
    if (post.viewer?.repost) return post.viewer.repost;
    const { data } = await createRecord(BskyType.FeedRepost, { subject: { uri: post.uri, cid: post.cid } }, signal);
    return data.uri;
}
export async function unmirrorBskyPost(postId: string, signal?: AbortSignal): Promise<void> {
    const post = await postMeta(postId, signal);
    if (post.viewer?.repost) await deleteRecord(post.viewer.repost, BskyType.FeedRepost, signal);
}
export async function followBskyProfile(actor: string, signal?: AbortSignal): Promise<boolean> {
    const { data } = await agent(signal).getProfile({ actor }, { signal });
    if (!data.viewer?.following) await createRecord(BskyType.GraphFollow, { subject: data.did }, signal);
    return true;
}
export async function unfollowBskyProfile(actor: string, signal?: AbortSignal): Promise<boolean> {
    const { data } = await agent(signal).getProfile({ actor }, { signal });
    if (data.viewer?.following) await deleteRecord(data.viewer.following, BskyType.GraphFollow, signal);
    return true;
}
export async function blockBskyProfile(actor: string, signal?: AbortSignal): Promise<boolean> {
    const { data } = await agent(signal).getProfile({ actor }, { signal });
    if (!data.viewer?.blocking) await createRecord(BskyType.GraphBlock, { subject: data.did }, signal);
    return true;
}
export async function unblockBskyProfile(actor: string, signal?: AbortSignal): Promise<boolean> {
    const { data } = await agent(signal).getProfile({ actor }, { signal });
    if (data.viewer?.blocking) await deleteRecord(data.viewer.blocking, BskyType.GraphBlock, signal);
    return true;
}
export async function muteBskyProfile(actor: string, signal?: AbortSignal): Promise<boolean> {
    await agent(signal).app.bsky.graph.muteActor({ actor }, { signal });
    return true;
}
export async function unmuteBskyProfile(actor: string, signal?: AbortSignal): Promise<boolean> {
    await agent(signal).app.bsky.graph.unmuteActor({ actor }, { signal });
    return true;
}
export async function deleteBskyPost(postId: string, signal?: AbortSignal): Promise<boolean> {
    await deleteRecord(PostAtUri.fromId(postId).toUri(), BskyType.FeedPost, signal);
    return true;
}
