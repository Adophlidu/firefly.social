import type { Account } from '@lens-protocol/client';

import { LENS_PRO_GROUP_ID } from '#/constants/lens.js';
import type { PageSize, PostReactionType } from '#/providers/lens/lensEnums.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { LENS_PROFILE_FRAGMENT } from '#/providers/lens/lensProfileApi.js';

const LENS_POST_REACTIONS_QUERY = `
    query FireflyLensPostReactions($request: PostReactionsRequest!, $proGroupId: String!) {
        postReactions(request: $request) {
            items {
                account {
                    ...FireflyLensProfile
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

const LENS_WHO_REFERENCED_POST_QUERY = `
    query FireflyLensWhoReferencedPost($request: WhoReferencedPostRequest!, $proGroupId: String!) {
        whoReferencedPost(request: $request) {
            items {
                ...FireflyLensProfile
            }
            pageInfo {
                next
            }
        }
    }
    ${LENS_PROFILE_FRAGMENT}
`;

interface LensPageInfo {
    next: string | null;
}

interface LensPostReactionsRequest {
    cursor?: string;
    pageSize: PageSize;
    post: string;
    filter: {
        anyOf: [PostReactionType.Upvote];
    };
}

interface LensWhoReferencedPostRequest {
    cursor?: string;
    pageSize: PageSize;
    post: string;
    referenceTypes: ['REPOST_OF'];
}

export function fetchLensPostReactions(request: LensPostReactionsRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { postReactions: { items: Array<{ account: Account }>; pageInfo: LensPageInfo } | null },
        { request: LensPostReactionsRequest; proGroupId: string }
    >('FireflyLensPostReactions', LENS_POST_REACTIONS_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ postReactions }) => postReactions,
    );
}

export function fetchLensWhoReferencedPost(request: LensWhoReferencedPostRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { whoReferencedPost: { items: Account[]; pageInfo: LensPageInfo } | null },
        { request: LensWhoReferencedPostRequest; proGroupId: string }
    >(
        'FireflyLensWhoReferencedPost',
        LENS_WHO_REFERENCED_POST_QUERY,
        { request, proGroupId: LENS_PRO_GROUP_ID },
        signal,
    ).then(({ whoReferencedPost }) => whoReferencedPost);
}
