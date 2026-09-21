import { PostReactionType } from '#/providers/lens/lensEnums.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';

const LENS_ADD_REACTION_MUTATION = `
    mutation FireflyLensAddReaction($request: AddReactionRequest!) {
        value: addReaction(request: $request) {
            __typename
            ... on AddReactionResponse {
                success
            }
            ... on AddReactionFailure {
                reason
            }
        }
    }
`;

const LENS_UNDO_REACTION_MUTATION = `
    mutation FireflyLensUndoReaction($request: UndoReactionRequest!) {
        value: undoReaction(request: $request) {
            __typename
            ... on UndoReactionResponse {
                success
            }
            ... on UndoReactionFailure {
                reason
            }
        }
    }
`;

const LENS_BOOKMARK_POST_MUTATION = `
    mutation FireflyLensBookmarkPost($request: BookmarkPostRequest!) {
        value: bookmarkPost(request: $request)
    }
`;

const LENS_UNDO_BOOKMARK_POST_MUTATION = `
    mutation FireflyLensUndoBookmarkPost($request: BookmarkPostRequest!) {
        value: undoBookmarkPost(request: $request)
    }
`;

interface LensReactionResult {
    __typename: string;
    success?: boolean;
    reason?: string;
}

interface LensReactionRequest {
    post: string;
    reaction: PostReactionType.Upvote;
}

interface LensBookmarkRequest {
    post: string;
}

function ensureLensReactionSucceeded(result: LensReactionResult | null) {
    if (result?.success === true) return;
    throw new Error(result?.reason || 'Lens reaction failed');
}

function ensureLensVoidResult(result: unknown, errorMessage: string) {
    if (result === null) return;
    throw new Error(errorMessage);
}

export async function addLensPostReaction(postId: string, signal?: AbortSignal): Promise<void> {
    const { value } = await queryLensGraphQL<{ value: LensReactionResult | null }, { request: LensReactionRequest }>(
        'FireflyLensAddReaction',
        LENS_ADD_REACTION_MUTATION,
        { request: { post: postId, reaction: PostReactionType.Upvote } },
        signal,
    );
    ensureLensReactionSucceeded(value);
}

export async function undoLensPostReaction(postId: string, signal?: AbortSignal): Promise<void> {
    const { value } = await queryLensGraphQL<{ value: LensReactionResult | null }, { request: LensReactionRequest }>(
        'FireflyLensUndoReaction',
        LENS_UNDO_REACTION_MUTATION,
        { request: { post: postId, reaction: PostReactionType.Upvote } },
        signal,
    );
    ensureLensReactionSucceeded(value);
}

export async function addLensPostBookmark(postId: string, signal?: AbortSignal): Promise<void> {
    const { value } = await queryLensGraphQL<{ value: unknown }, { request: LensBookmarkRequest }>(
        'FireflyLensBookmarkPost',
        LENS_BOOKMARK_POST_MUTATION,
        { request: { post: postId } },
        signal,
    );
    ensureLensVoidResult(value, 'Lens bookmark failed');
}

export async function undoLensPostBookmark(postId: string, signal?: AbortSignal): Promise<void> {
    const { value } = await queryLensGraphQL<{ value: unknown }, { request: LensBookmarkRequest }>(
        'FireflyLensUndoBookmarkPost',
        LENS_UNDO_BOOKMARK_POST_MUTATION,
        { request: { post: postId } },
        signal,
    );
    ensureLensVoidResult(value, 'Lens unbookmark failed');
}
