import { NotificationType, Source } from '@dimensiondev/enums';

import { formatFireflyNotification } from '#/helpers/formatFireflyNotification.js';
import { resolveUnifiedNotificationType } from '#/helpers/resolveUnifiedNotificationType.js';
import { normalizeCast, normalizeUser } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import type {
    AnnouncementNotification,
    CopyTradeNotification,
    LikeSwapNotification,
    PerpsNotification,
    PolymarketRewardNotification,
    SwapQuoteNotification,
    UnifiedNotification,
    V2NotificationRow,
} from '#/providers/types/Firefly.js';
import { type Notification, type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function readString(row: V2NotificationRow, key: string): string | undefined {
    const value = row[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * v2 rows carry no top-level timestamp: business payloads keep `created_at`
 * (and `event_time` in seconds), Farcaster rows keep the formatter's
 * `timestamp`. Every source is tried so ordering survives missing fields.
 */
function resolveV2RowTimestamp(row: V2NotificationRow): number | undefined {
    const candidates = [row.created_at, row.timestamp];
    for (const candidate of candidates) {
        if (typeof candidate === 'string') {
            const time = new Date(candidate).getTime();
            if (Number.isFinite(time)) return time;
        }
    }

    if (typeof row.event_time === 'number' && Number.isFinite(row.event_time)) {
        return row.event_time > 1e12 ? row.event_time : row.event_time * 1000;
    }
    return undefined;
}

function resolveV2NotificationId(row: V2NotificationRow, timestamp: number | undefined): string {
    const anchor =
        readString(row, 'post_id') ??
        readString(row, 'reaction_id') ??
        readString(row, 'target_id') ??
        readString(row, 'hash') ??
        readString(row, 'biz_id') ??
        readString(row, 'coin') ??
        '';
    return `${row.mainType}-${row.subType}-${timestamp ?? 0}-${anchor}`;
}

function getV2RowUser(row: V2NotificationRow) {
    return isRecord(row.user) ? row.user : undefined;
}

/** Minimal Lens profile for a v2 lens row actor; every display field degrades. */
function createLensProfile(row: V2NotificationRow): Profile | null {
    const user = getV2RowUser(row);
    const handle = readString(row, 'from_handle') ?? (user?.handle as string | undefined);
    const id = readString(row, 'from_id');
    const displayName = (user?.display_name as string | undefined) ?? handle ?? id;
    // Lens handles are the stable id when the row carries no numeric id.
    const profileId = id ?? handle ?? displayName;
    if (!profileId) return null;

    return {
        profileId,
        profileSource: Source.Lens,
        source: Source.Lens,
        displayName: displayName ?? '',
        handle: handle ?? '',
        fullHandle: handle ?? '',
        pfp: (user?.avatar as string | undefined) ?? '',
        followerCount: 0,
        followingCount: 0,
        status: ProfileStatus.Active,
        verified: false,
    };
}

function readHttpUrl(row: V2NotificationRow, key: string): string | undefined {
    const value = readString(row, key);
    if (!value) return undefined;

    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
    } catch {
        return undefined;
    }
}

/**
 * Announcement rows, and rows of a type this client does not know, render
 * their `title`/`post_body` (the fields every client agreed to show for
 * unknown types). A row with neither has nothing to show and is dropped.
 */
function formatAnnouncementRow(
    row: V2NotificationRow,
    variant: AnnouncementNotification['data']['variant'],
    timestamp: number | undefined,
    notificationId: string,
): AnnouncementNotification | null {
    const title = readString(row, 'title')?.trim();
    const body = readString(row, 'post_body')?.trim();
    if (!title && !body) return null;
    return {
        source: Source.Firefly,
        notificationId: readString(row, 'notificationId') ?? notificationId,
        type: NotificationType.Announcement,
        data: { variant, title, body, linkUrl: readHttpUrl(row, 'link_url') },
        timestamp: timestamp ?? 0,
    };
}

function formatFarcasterRow(row: V2NotificationRow, notificationType: number, timestamp: number | undefined) {
    const formatted = formatFireflyNotification('', {
        notificationType,
        cast: isRecord(row.cast) ? normalizeCast(row.cast as never) : null,
        user: isRecord(row.user) ? normalizeUser(row.user as never) : null,
        users: Array.isArray(row.users)
            ? (row.users.filter(isRecord).map((user) => normalizeUser(user as never)) as never)
            : null,
        timestamp: readString(row, 'timestamp') ?? (timestamp ? new Date(timestamp).toISOString() : ''),
    });
    if (!formatted) return null;
    return { ...formatted, notificationId: resolveV2NotificationId(row, timestamp) };
}

/**
 * Formats one v2 notification row into a client notification. Rows whose type
 * is unknown, or whose payload is too malformed to render, return null and are
 * dropped by the caller.
 */
export function formatUnifiedNotificationRow(row: V2NotificationRow): Notification | null {
    const resolved = resolveUnifiedNotificationType(row.mainType, row.subType);
    if (!resolved) return null;

    const timestamp = resolveV2RowTimestamp(row);
    const notificationId = resolveV2NotificationId(row, timestamp);
    const user = getV2RowUser(row);

    switch (resolved.kind) {
        case 'farcaster':
            return formatFarcasterRow(row, resolved.notificationType, timestamp);
        case 'lens': {
            // Only the actor-centric lens shapes render safely today; post-shaped
            // lens payloads are still unconfirmed, so those rows are skipped.
            if (resolved.type !== NotificationType.Follow) return null;
            const profile = createLensProfile(row);
            if (!profile) return null;
            return {
                source: Source.Lens,
                notificationId,
                type: NotificationType.Follow,
                followers: [profile],
                timestamp: timestamp ?? 0,
            };
        }
        case 'announcement':
            return formatAnnouncementRow(row, 'announcement', timestamp, notificationId);
        case 'unknown':
            return formatAnnouncementRow(row, 'fallback', timestamp, notificationId);
        case 'swapQuote': {
            if (!user) return null;
            return {
                source: Source.Firefly,
                notificationId,
                type: NotificationType.Quote,
                data: row as unknown as SwapQuoteNotification['data'],
                timestamp: timestamp ?? 0,
            } satisfies SwapQuoteNotification;
        }
        case 'firefly': {
            switch (resolved.type) {
                case NotificationType.Copy: {
                    if (!user) return null;
                    return {
                        source: Source.Firefly,
                        notificationId,
                        type: NotificationType.Copy,
                        data: row as unknown as CopyTradeNotification['data'],
                        timestamp: timestamp ?? 0,
                    } satisfies CopyTradeNotification;
                }
                case NotificationType.PerpsFilled:
                case NotificationType.PerpsLiquidated:
                case NotificationType.PerpsNearLiq:
                case NotificationType.PerpsSl:
                case NotificationType.PerpsTp:
                    return {
                        source: Source.Firefly,
                        notificationId,
                        type: resolved.type,
                        data: row as unknown as PerpsNotification['data'],
                        timestamp: timestamp ?? 0,
                    } satisfies PerpsNotification;
                case NotificationType.PredictionReward: {
                    // The renderer degrades per field (amount chain, record_type
                    // ?? ''), so rows without a record_type still render instead
                    // of being dropped.
                    return {
                        source: Source.Firefly,
                        notificationId:
                            readString(row, 'biz_id') ?? readString(row, 'notificationId') ?? notificationId,
                        type: NotificationType.PredictionReward,
                        data: row as unknown as PolymarketRewardNotification['data'],
                        timestamp: timestamp ?? 0,
                    } satisfies PolymarketRewardNotification;
                }
                case NotificationType.Tips:
                    // Tips keep coming from the v1 endpoint, which carries the tip
                    // context this row lacks; the All tab merges that source, so
                    // rendering the v2 row too would duplicate it.
                    return null;
                case NotificationType.LikeSwap: {
                    // The stored anchor is `reaction_id` on the legacy shape and
                    // `post_id` (the swap tx hash) on rows from the current
                    // ingestion; the chain id only exists inside `swap` there.
                    const reactionId = readString(row, 'reaction_id') ?? readString(row, 'post_id');
                    if (!reactionId || !user) return null;
                    const swap = isRecord(row.swap) ? row.swap : undefined;
                    const chainId = typeof row.chain_id === 'number' ? row.chain_id : Number(swap?.chain_id);
                    return {
                        source: Source.Firefly,
                        notificationId,
                        type: NotificationType.LikeSwap,
                        data: {
                            ...row,
                            reaction_id: reactionId,
                            ...(Number.isSafeInteger(chainId) && chainId > 0 ? { chain_id: chainId } : {}),
                            user: user as never,
                        } as unknown as LikeSwapNotification['data'],
                        timestamp: timestamp ?? 0,
                    } satisfies LikeSwapNotification;
                }
                case NotificationType.LikeMatters:
                case NotificationType.LikeMirror:
                case NotificationType.LikeParagraph:
                case NotificationType.LikeLimo:
                case NotificationType.LikeBets:
                case NotificationType.LikeDAO: {
                    if (!user) return null;
                    return {
                        source: Source.Firefly,
                        notificationId,
                        type: resolved.type,
                        data: row as unknown as UnifiedNotification['data'],
                        timestamp: timestamp ?? 0,
                    } satisfies UnifiedNotification;
                }
                case NotificationType.Announcement:
                    // Announcements resolve to their own kind, never to `firefly`.
                    return null;
                case NotificationType.Schedule:
                    // Schedule notifications keep coming from the per-task v1
                    // endpoint, which carries the draft content this row lacks.
                    return null;
                default:
                    return null;
            }
        }
        default:
            return null;
    }
}
