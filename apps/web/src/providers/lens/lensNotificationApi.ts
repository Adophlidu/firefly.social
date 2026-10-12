import type { Notification } from '@lens-protocol/client';

import { LENS_PRO_GROUP_ID } from '#/constants/lens.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { POST_NOTIFICATION_FRAGMENTS } from '#/providers/lens/lensPostQueryApi.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/notifications.ts#L514-L522
const LENS_NOTIFICATIONS_QUERY = `
    query FireflyLensNotifications($request: NotificationRequest!, $proGroupId: String!) {
        notifications(request: $request) {
            items {
                __typename
                ... on AccountActionExecutedNotification {
                    id
                }
                ... on GroupMembershipRequestApprovedNotification {
                    id
                }
                ... on GroupMembershipRequestRejectedNotification {
                    id
                }
                ... on PostActionExecutedNotification {
                    id
                    actions {
                        __typename
                        ... on TippingPostActionExecuted {
                            executedBy {
                                ...FireflyLensPostAccount
                            }
                            executedAt
                        }
                        ... on SimpleCollectPostActionExecuted {
                            executedBy {
                                ...FireflyLensPostAccount
                            }
                            executedAt
                        }
                        ... on UnknownPostActionExecuted {
                            executedBy {
                                ...FireflyLensPostAccount
                            }
                            executedAt
                        }
                    }
                    post {
                        ...FireflyLensPost
                    }
                }
                ... on FollowNotification {
                    id
                    followers {
                        account {
                            ...FireflyLensPostAccount
                        }
                        followedAt
                    }
                }
                ... on ReactionNotification {
                    id
                    reactions {
                        account {
                            ...FireflyLensPostAccount
                        }
                        reactions {
                            reactedAt
                            reaction
                        }
                    }
                    post {
                        ...FireflyLensPost
                    }
                }
                ... on CommentNotification {
                    id
                    comment {
                        ...FireflyLensPost
                    }
                }
                ... on RepostNotification {
                    id
                    reposts {
                        account {
                            ...FireflyLensPostAccount
                        }
                        repostedAt
                        repostId
                    }
                    post {
                        ...FireflyLensPost
                    }
                }
                ... on QuoteNotification {
                    id
                    quote {
                        ...FireflyLensPost
                    }
                }
                ... on MentionNotification {
                    id
                    post {
                        ...FireflyLensPost
                    }
                }
            }
            pageInfo {
                next
            }
        }
    }
    ${POST_NOTIFICATION_FRAGMENTS}
`;

interface LensNotificationsRequest {
    cursor?: string;
    orderBy: 'DEFAULT';
    filter: { includeLowScore: boolean; timeBasedAggregation: boolean };
}

interface LensNotificationPage {
    items: Notification[];
    pageInfo: { next: string | null };
}

export function fetchLensNotifications(request: LensNotificationsRequest, signal?: AbortSignal) {
    return queryLensGraphQL<
        { notifications: LensNotificationPage },
        { request: LensNotificationsRequest; proGroupId: string }
    >('FireflyLensNotifications', LENS_NOTIFICATIONS_QUERY, { request, proGroupId: LENS_PRO_GROUP_ID }, signal).then(
        ({ notifications }) => notifications,
    );
}
