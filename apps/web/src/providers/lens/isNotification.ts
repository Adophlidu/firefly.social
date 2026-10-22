import type {
    AccountActionExecutedNotification,
    CommentNotification,
    FollowNotification,
    GroupMembershipRequestApprovedNotification,
    GroupMembershipRequestRejectedNotification,
    MentionNotification,
    Post,
    PostActionExecutedNotification,
    QuoteNotification,
    ReactionNotification,
    RepostNotification,
} from '@lens-protocol/client';

function isNotification<
    T extends {
        __typename: unknown;
    },
>(typename: T['__typename']): (x: unknown) => x is T {
    return (x: unknown): x is T => {
        if (!x) return false;
        if (typeof x !== 'object') return false;
        if (!('__typename' in x)) return false;
        return (x as { __typename: string }).__typename === typename;
    };
}

type LensQuoteNotification = QuoteNotification & { quote: Post };
type LensCommentNotification = CommentNotification & { comment: Post };

export const isRepostNotification = isNotification<RepostNotification>('RepostNotification');
export const isQuoteNotification = isNotification<LensQuoteNotification>('QuoteNotification');
export const isReactionNotification = isNotification<ReactionNotification>('ReactionNotification');
export const isCommentNotification = isNotification<LensCommentNotification>('CommentNotification');
export const isFollowNotification = isNotification<FollowNotification>('FollowNotification');
export const isMentionNotification = isNotification<MentionNotification>('MentionNotification');
export const isAccountActionExecutedNotification = isNotification<AccountActionExecutedNotification>(
    'AccountActionExecutedNotification',
);
export const isGroupMembershipRequestApprovedNotification = isNotification<GroupMembershipRequestApprovedNotification>(
    'GroupMembershipRequestApprovedNotification',
);
export const isGroupMembershipRequestRejectedNotification = isNotification<GroupMembershipRequestRejectedNotification>(
    'GroupMembershipRequestRejectedNotification',
);
export const isPostActionExecutedNotification = isNotification<PostActionExecutedNotification>(
    'PostActionExecutedNotification',
);
