import { compactProfileForPageTransfer } from '#/helpers/compactProfileForPageTransfer.js';
import type { Poll } from '#/providers/types/Poll.js';
import type { Channel, Post, Profile } from '#/providers/types/SocialMedia.js';

type ViewerPostState = Pick<
    Post,
    | 'canAct'
    | 'canComment'
    | 'canDecrypt'
    | 'canMirror'
    | 'canQuote'
    | 'hasActed'
    | 'hasBookmarked'
    | 'hasLiked'
    | 'hasMirrored'
    | 'hasQuoted'
    | 'hasReported'
>;

function stripViewerPostState(post: Post): Omit<Post, keyof ViewerPostState> {
    const publicPost = { ...post };
    delete publicPost.canAct;
    delete publicPost.canComment;
    delete publicPost.canDecrypt;
    delete publicPost.canMirror;
    delete publicPost.canQuote;
    delete publicPost.hasActed;
    delete publicPost.hasBookmarked;
    delete publicPost.hasLiked;
    delete publicPost.hasMirrored;
    delete publicPost.hasQuoted;
    delete publicPost.hasReported;
    return publicPost;
}

function compactAuthor(author: Post['author'], sharedAuthors?: Map<string, Post['author']>): Post['author'] {
    const key = `${author.profileSource}:${author.profileId}`;
    const cached = sharedAuthors?.get(key);
    if (cached) return cached;

    const compacted: Post['author'] = {
        ...compactProfileForPageTransfer(author),
        bio: undefined,
    };
    sharedAuthors?.set(key, compacted);
    return compacted;
}

function compactOptionalProfile(profile: Profile | undefined, sharedAuthors?: Map<string, Profile>) {
    return profile ? compactAuthor(profile, sharedAuthors) : undefined;
}

function compactProfileList(profiles: Profile[] | undefined, sharedAuthors?: Map<string, Profile>) {
    return profiles?.map((profile) => compactAuthor(profile, sharedAuthors));
}

function stripViewerChannelState(channel: Channel | undefined, sharedAuthors?: Map<string, Profile>) {
    if (!channel) return undefined;

    const publicChannel = {
        ...channel,
        hosts: compactProfileList(channel.hosts, sharedAuthors),
        lead: compactOptionalProfile(channel.lead, sharedAuthors),
    };
    delete publicChannel.blocked;
    delete publicChannel.canJoin;
    delete publicChannel.canLeave;
    delete publicChannel.isMember;
    delete publicChannel.membershipStatus;
    delete publicChannel.mutualFollowerCount;
    return publicChannel;
}

function stripViewerPollState(poll: Poll | undefined) {
    if (!poll) return undefined;
    return {
        ...poll,
        options: poll.options.map((option) => {
            const publicOption = { ...option };
            delete publicOption.isVoted;
            return publicOption;
        }),
    };
}

/**
 * Compact a related post (root/commentOn) down to one level: PostRoot/PostParent render these
 * on comment posts, and getThreads resolves the thread root from them on the client, so they
 * must survive the transfer — but their own nested parents are never rendered and can be dropped.
 */
function compactRelatedPost(
    post: Post,
    sharedPosts?: Map<string, Post>,
    sharedAuthors?: Map<string, Post['author']>,
): Post {
    const key = `${post.source}:${post.postId}`;
    const cached = sharedPosts?.get(key);
    if (cached) return cached;

    const compacted: Post = {
        ...stripViewerPostState(post),
        author: compactAuthor(post.author, sharedAuthors),
        channel: stripViewerChannelState(post.channel, sharedAuthors),
        comments: undefined,
        root: undefined,
        commentOn: undefined,
        embedPosts: undefined,
        firstComment: undefined,
        mirrorOn: undefined,
        mirrors: compactProfileList(post.mirrors, sharedAuthors),
        moderator: compactOptionalProfile(post.moderator, sharedAuthors),
        parentAuthor: compactOptionalProfile(post.parentAuthor, sharedAuthors),
        poll: stripViewerPollState(post.poll),
        quoteOn: undefined,
        reactions: compactProfileList(post.reactions, sharedAuthors),
        reporter: compactOptionalProfile(post.reporter, sharedAuthors),
        threads: undefined,
    };
    sharedPosts?.set(key, compacted);
    return compacted;
}

/** Drop nested/heavy fields before passing post data through the RSC client boundary. */
function compactPost(post: Post, sharedPosts: Map<string, Post>, sharedAuthors: Map<string, Post['author']>): Post {
    return {
        ...stripViewerPostState(post),
        author: compactAuthor(post.author, sharedAuthors),
        channel: stripViewerChannelState(post.channel, sharedAuthors),
        commentOn: post.commentOn ? compactRelatedPost(post.commentOn, sharedPosts, sharedAuthors) : undefined,
        comments: post.comments?.map((comment) => compactRelatedPost(comment, sharedPosts, sharedAuthors)),
        embedPosts: post.embedPosts?.map((embedPost) => compactRelatedPost(embedPost, sharedPosts, sharedAuthors)),
        firstComment: post.firstComment ? compactRelatedPost(post.firstComment, sharedPosts, sharedAuthors) : undefined,
        mirrorOn: post.mirrorOn ? compactRelatedPost(post.mirrorOn, sharedPosts, sharedAuthors) : undefined,
        mirrors: compactProfileList(post.mirrors, sharedAuthors),
        moderator: compactOptionalProfile(post.moderator, sharedAuthors),
        parentAuthor: compactOptionalProfile(post.parentAuthor, sharedAuthors),
        poll: stripViewerPollState(post.poll),
        quoteOn: post.quoteOn ? compactRelatedPost(post.quoteOn, sharedPosts, sharedAuthors) : undefined,
        reactions: compactProfileList(post.reactions, sharedAuthors),
        reporter: compactOptionalProfile(post.reporter, sharedAuthors),
        root: post.root ? compactRelatedPost(post.root, sharedPosts, sharedAuthors) : undefined,
        threads: post.threads?.map((thread) => compactRelatedPost(thread, sharedPosts, sharedAuthors)),
    };
}

export function compactPostForPageTransfer(post: Post, sharedPosts = new Map<string, Post>()): Post {
    return compactPost(post, sharedPosts, new Map<string, Post['author']>());
}

export function compactPostsForPageTransfer(posts: Post[]) {
    // Posts in one thread share the same root; reusing one compacted instance lets the RSC
    // serializer dedupe it by reference instead of embedding a copy per post. Authors are
    // interned the same way so repeated bylines do not bloat the SSR payload.
    const sharedPosts = new Map<string, Post>();
    const sharedAuthors = new Map<string, Post['author']>();
    return posts.map((post) => compactPost(post, sharedPosts, sharedAuthors));
}
