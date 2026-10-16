import type {
    AppBskyActorDefs,
    AppBskyActorGetPreferences,
    AppBskyActorGetProfile,
    AppBskyActorGetProfiles,
    AppBskyActorGetSuggestions,
    AppBskyActorProfile,
    AppBskyActorPutPreferences,
    AppBskyActorSearchActors,
    AppBskyFeedGetActorLikes,
    AppBskyFeedGetAuthorFeed,
    AppBskyFeedGetFeed,
    AppBskyFeedGetFeedGenerator,
    AppBskyFeedGetFeedGenerators,
    AppBskyFeedGetLikes,
    AppBskyFeedGetPosts,
    AppBskyFeedGetPostThread,
    AppBskyFeedGetQuotes,
    AppBskyFeedGetRepostedBy,
    AppBskyFeedGetTimeline,
    AppBskyFeedSearchPosts,
    AppBskyGraphGetFollowers,
    AppBskyGraphGetFollows,
    AppBskyGraphGetKnownFollowers,
    AppBskyGraphGetMutes,
    AppBskyGraphMuteActor,
    AppBskyGraphUnmuteActor,
    AppBskyNotificationListNotifications,
    AppBskyNotificationPutPreferences,
    AppBskyUnspeccedGetPopularFeedGenerators,
    AppBskyUnspeccedGetSuggestedUsers,
    ComAtprotoIdentityResolveHandle,
    ComAtprotoRepoApplyWrites,
    ComAtprotoRepoCreateRecord,
    ComAtprotoRepoDeleteRecord,
    ComAtprotoRepoGetRecord,
    ComAtprotoRepoPutRecord,
    ComAtprotoRepoUploadBlob,
    ComAtprotoServerCreateSession,
    ComAtprotoServerDescribeServer,
    ComAtprotoServerGetServiceAuth,
    ComAtprotoServerGetSession,
    ComAtprotoServerRefreshSession,
} from '@atproto/api';

import { waitWithAbortSignal } from '#/helpers/waitWithAbortSignal.js';
import { BskyErrorCode, BskyMethod, BskyType } from '#/providers/bsky/bskyEnums.js';
import { BSKY_LABELER_DID, parseBskyPreferences, replaceSavedFeeds } from '#/providers/bsky/bskyPreferences.js';
import { isBsky } from '#/providers/bsky/bskyTypes.js';

export interface BskyRequestOptions {
    signal?: AbortSignal;
    headers?: HeadersInit;
}
export class BskyXrpcError extends Error {
    constructor(
        public status: number,
        public error: string,
        message: string,
    ) {
        super(message);
        this.name = 'BskyXrpcError';
    }
}

interface Transport {
    readonly did?: string;
    fetchHandler(url: string, init?: RequestInit): Promise<Response>;
}

export class BskyClient {
    private labelers: string[] = [];
    private preferencesUpdate: Promise<void> = Promise.resolve();
    constructor(public readonly sessionManager: Transport) {}

    get assertDid() {
        const did = this.sessionManager.did;
        if (!did) throw new Error('Bsky session is required');
        return did;
    }

    private async request<T>(nsid: BskyMethod, init: RequestInit, query = '') {
        init.signal?.throwIfAborted();
        const headers = new Headers(init.headers);
        headers.set(
            'atproto-accept-labelers',
            [`${BSKY_LABELER_DID};redact`, ...this.labelers, headers.get('atproto-accept-labelers')]
                .filter(Boolean)
                .join(', '),
        );
        const response = await this.sessionManager.fetchHandler(`/xrpc/${nsid}${query}`, { ...init, headers });
        if (!response.ok) {
            const body = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
            init.signal?.throwIfAborted();
            throw new BskyXrpcError(
                response.status,
                body?.error ?? BskyErrorCode.Unknown,
                body?.message ?? response.statusText,
            );
        }
        const raw = await response.text();
        init.signal?.throwIfAborted();
        return {
            success: true,
            headers: Object.fromEntries(response.headers),
            data: (raw ? JSON.parse(raw) : undefined) as T,
        };
    }

    private query<P, R>(nsid: BskyMethod) {
        return (params?: P, options?: BskyRequestOptions) => {
            const query = new URLSearchParams();
            for (const [key, value] of Object.entries(params ?? {})) {
                if (value === undefined || value === null) continue;

                for (const item of Array.isArray(value) ? value : [value]) query.append(key, String(item));
            }

            return this.request<R>(nsid, { ...options, method: 'GET' }, query.size ? `?${query}` : '');
        };
    }

    private procedure<P, R>(nsid: BskyMethod) {
        return (body?: P, options?: BskyRequestOptions) => {
            const headers = new Headers(options?.headers);
            headers.set('content-type', 'application/json');
            return this.request<R>(nsid, {
                ...options,
                headers,
                method: 'POST',
                body: body === undefined ? undefined : JSON.stringify(body),
            });
        };
    }
    app = {
        bsky: {
            actor: {
                getProfile: this.query<AppBskyActorGetProfile.QueryParams, AppBskyActorGetProfile.OutputSchema>(
                    BskyMethod.ActorGetProfile,
                ),
                getProfiles: this.query<AppBskyActorGetProfiles.QueryParams, AppBskyActorGetProfiles.OutputSchema>(
                    BskyMethod.ActorGetProfiles,
                ),
                getPreferences: this.query<
                    AppBskyActorGetPreferences.QueryParams,
                    AppBskyActorGetPreferences.OutputSchema
                >(BskyMethod.ActorGetPreferences),
                getSuggestions: this.query<
                    AppBskyActorGetSuggestions.QueryParams,
                    AppBskyActorGetSuggestions.OutputSchema
                >(BskyMethod.ActorGetSuggestions),
                searchActors: this.query<AppBskyActorSearchActors.QueryParams, AppBskyActorSearchActors.OutputSchema>(
                    BskyMethod.ActorSearchActors,
                ),
                putPreferences: this.procedure<AppBskyActorPutPreferences.InputSchema, undefined>(
                    BskyMethod.ActorPutPreferences,
                ),
            },
            feed: {
                getAuthorFeed: this.query<AppBskyFeedGetAuthorFeed.QueryParams, AppBskyFeedGetAuthorFeed.OutputSchema>(
                    BskyMethod.FeedGetAuthorFeed,
                ),
                getActorLikes: this.query<AppBskyFeedGetActorLikes.QueryParams, AppBskyFeedGetActorLikes.OutputSchema>(
                    BskyMethod.FeedGetActorLikes,
                ),
                getTimeline: this.query<AppBskyFeedGetTimeline.QueryParams, AppBskyFeedGetTimeline.OutputSchema>(
                    BskyMethod.FeedGetTimeline,
                ),
                getFeed: this.query<AppBskyFeedGetFeed.QueryParams, AppBskyFeedGetFeed.OutputSchema>(
                    BskyMethod.FeedGetFeed,
                ),
                getFeedGenerator: this.query<
                    AppBskyFeedGetFeedGenerator.QueryParams,
                    AppBskyFeedGetFeedGenerator.OutputSchema
                >(BskyMethod.FeedGetFeedGenerator),
                getFeedGenerators: this.query<
                    AppBskyFeedGetFeedGenerators.QueryParams,
                    AppBskyFeedGetFeedGenerators.OutputSchema
                >(BskyMethod.FeedGetFeedGenerators),
                getLikes: this.query<AppBskyFeedGetLikes.QueryParams, AppBskyFeedGetLikes.OutputSchema>(
                    BskyMethod.FeedGetLikes,
                ),
                getPostThread: this.query<AppBskyFeedGetPostThread.QueryParams, AppBskyFeedGetPostThread.OutputSchema>(
                    BskyMethod.FeedGetPostThread,
                ),
                getPosts: this.query<AppBskyFeedGetPosts.QueryParams, AppBskyFeedGetPosts.OutputSchema>(
                    BskyMethod.FeedGetPosts,
                ),
                getQuotes: this.query<AppBskyFeedGetQuotes.QueryParams, AppBskyFeedGetQuotes.OutputSchema>(
                    BskyMethod.FeedGetQuotes,
                ),
                getRepostedBy: this.query<AppBskyFeedGetRepostedBy.QueryParams, AppBskyFeedGetRepostedBy.OutputSchema>(
                    BskyMethod.FeedGetRepostedBy,
                ),
                searchPosts: this.query<AppBskyFeedSearchPosts.QueryParams, AppBskyFeedSearchPosts.OutputSchema>(
                    BskyMethod.FeedSearchPosts,
                ),
            },
            graph: {
                getFollowers: this.query<AppBskyGraphGetFollowers.QueryParams, AppBskyGraphGetFollowers.OutputSchema>(
                    BskyMethod.GraphGetFollowers,
                ),
                getFollows: this.query<AppBskyGraphGetFollows.QueryParams, AppBskyGraphGetFollows.OutputSchema>(
                    BskyMethod.GraphGetFollows,
                ),
                getKnownFollowers: this.query<
                    AppBskyGraphGetKnownFollowers.QueryParams,
                    AppBskyGraphGetKnownFollowers.OutputSchema
                >(BskyMethod.GraphGetKnownFollowers),
                getMutes: this.query<AppBskyGraphGetMutes.QueryParams, AppBskyGraphGetMutes.OutputSchema>(
                    BskyMethod.GraphGetMutes,
                ),
                muteActor: this.procedure<AppBskyGraphMuteActor.InputSchema, undefined>(BskyMethod.GraphMuteActor),
                unmuteActor: this.procedure<AppBskyGraphUnmuteActor.InputSchema, undefined>(
                    BskyMethod.GraphUnmuteActor,
                ),
            },
            notification: {
                listNotifications: this.query<
                    AppBskyNotificationListNotifications.QueryParams,
                    AppBskyNotificationListNotifications.OutputSchema
                >(BskyMethod.NotificationListNotifications),
                putPreferences: this.procedure<AppBskyNotificationPutPreferences.InputSchema, undefined>(
                    BskyMethod.NotificationPutPreferences,
                ),
            },
            unspecced: {
                getPopularFeedGenerators: this.query<
                    AppBskyUnspeccedGetPopularFeedGenerators.QueryParams,
                    AppBskyUnspeccedGetPopularFeedGenerators.OutputSchema
                >(BskyMethod.UnspeccedGetPopularFeedGenerators),
                getSuggestedUsers: this.query<
                    AppBskyUnspeccedGetSuggestedUsers.QueryParams,
                    AppBskyUnspeccedGetSuggestedUsers.OutputSchema
                >(BskyMethod.UnspeccedGetSuggestedUsers),
            },
        },
    };
    com = {
        atproto: {
            identity: {
                resolveHandle: this.query<
                    ComAtprotoIdentityResolveHandle.QueryParams,
                    ComAtprotoIdentityResolveHandle.OutputSchema
                >(BskyMethod.IdentityResolveHandle),
            },
            server: {
                getSession: this.query<ComAtprotoServerGetSession.QueryParams, ComAtprotoServerGetSession.OutputSchema>(
                    BskyMethod.ServerGetSession,
                ),
                describeServer: this.query<
                    ComAtprotoServerDescribeServer.QueryParams,
                    ComAtprotoServerDescribeServer.OutputSchema
                >(BskyMethod.ServerDescribeServer),
                getServiceAuth: this.query<
                    ComAtprotoServerGetServiceAuth.QueryParams,
                    ComAtprotoServerGetServiceAuth.OutputSchema
                >(BskyMethod.ServerGetServiceAuth),
                createSession: this.procedure<
                    ComAtprotoServerCreateSession.InputSchema,
                    ComAtprotoServerCreateSession.OutputSchema
                >(BskyMethod.ServerCreateSession),
                deleteSession: this.procedure<undefined, undefined>(BskyMethod.ServerDeleteSession),
                refreshSession: this.procedure<
                    ComAtprotoServerRefreshSession.InputSchema,
                    ComAtprotoServerRefreshSession.OutputSchema
                >(BskyMethod.ServerRefreshSession),
            },
            repo: {
                getRecord: this.query<ComAtprotoRepoGetRecord.QueryParams, ComAtprotoRepoGetRecord.OutputSchema>(
                    BskyMethod.RepoGetRecord,
                ),
                applyWrites: this.procedure<
                    ComAtprotoRepoApplyWrites.InputSchema,
                    ComAtprotoRepoApplyWrites.OutputSchema
                >(BskyMethod.RepoApplyWrites),
                createRecord: this.procedure<
                    ComAtprotoRepoCreateRecord.InputSchema,
                    ComAtprotoRepoCreateRecord.OutputSchema
                >(BskyMethod.RepoCreateRecord),
                deleteRecord: this.procedure<
                    ComAtprotoRepoDeleteRecord.InputSchema,
                    ComAtprotoRepoDeleteRecord.Response['data']
                >(BskyMethod.RepoDeleteRecord),
                putRecord: this.procedure<ComAtprotoRepoPutRecord.InputSchema, ComAtprotoRepoPutRecord.OutputSchema>(
                    BskyMethod.RepoPutRecord,
                ),
            },
        },
    };

    getProfile = this.app.bsky.actor.getProfile;
    getProfiles = this.app.bsky.actor.getProfiles;
    getSuggestions = this.app.bsky.actor.getSuggestions;
    searchActors = this.app.bsky.actor.searchActors;
    getAuthorFeed = this.app.bsky.feed.getAuthorFeed;
    getActorLikes = this.app.bsky.feed.getActorLikes;
    getTimeline = this.app.bsky.feed.getTimeline;
    getFeed = this.app.bsky.feed.getFeed;
    getFeedGenerator = this.app.bsky.feed.getFeedGenerator;
    getFeedGenerators = this.app.bsky.feed.getFeedGenerators;
    getLikes = this.app.bsky.feed.getLikes;
    getPostThread = this.app.bsky.feed.getPostThread;
    getPosts = this.app.bsky.feed.getPosts;
    getQuotes = this.app.bsky.feed.getQuotes;
    getRepostedBy = this.app.bsky.feed.getRepostedBy;
    searchPosts = this.app.bsky.feed.searchPosts;
    getFollowers = this.app.bsky.graph.getFollowers;
    getFollows = this.app.bsky.graph.getFollows;
    getKnownFollowers = this.app.bsky.graph.getKnownFollowers;
    getMutes = this.app.bsky.graph.getMutes;
    listNotifications = this.app.bsky.notification.listNotifications;
    getPopularFeedGenerators = this.app.bsky.unspecced.getPopularFeedGenerators;
    getSuggestedUsers = this.app.bsky.unspecced.getSuggestedUsers;
    muteActor = this.app.bsky.graph.muteActor;
    unmuteActor = this.app.bsky.graph.unmuteActor;

    async uploadBlob(blob: Blob, options?: BskyRequestOptions) {
        return this.request<ComAtprotoRepoUploadBlob.OutputSchema>(BskyMethod.RepoUploadBlob, {
            ...options,
            method: 'POST',
            headers: {
                'content-type': blob.type || 'application/octet-stream',
                ...Object.fromEntries(new Headers(options?.headers)),
            },
            body: blob,
        });
    }

    getPreferences(options?: BskyRequestOptions) {
        return this.withPreferencesLock(async () => {
            const { data } = await this.app.bsky.actor.getPreferences({}, options);
            const prefs = parseBskyPreferences(data.preferences);
            if (!data.preferences.some(isBsky.actorSavedFeedsPrefV2)) {
                // Persist the migration before returning so generated IDs remain stable on later reads.
                await this.app.bsky.actor.putPreferences(
                    { preferences: replaceSavedFeeds(data.preferences, prefs.savedFeeds) },
                    options,
                );
            }
            this.labelers = prefs.moderationPrefs.labelers.map((x) => x.did).filter((x) => x !== BSKY_LABELER_DID);
            return prefs;
        }, options);
    }

    private withPreferencesLock<T>(task: () => Promise<T>, options?: BskyRequestOptions): Promise<T> {
        // Reads can migrate preferences, so they must share the queue with explicit updates.
        const operation = this.preferencesUpdate.then(() => {
            options?.signal?.throwIfAborted();
            return task();
        });
        this.preferencesUpdate = operation.then(
            () => undefined,
            () => undefined,
        );
        return waitWithAbortSignal(operation, options?.signal);
    }

    updateSavedFeeds(
        update: (items: AppBskyActorDefs.SavedFeed[]) => AppBskyActorDefs.SavedFeed[] | false,
        options?: BskyRequestOptions,
    ) {
        return this.withPreferencesLock(async () => {
            const { data } = await this.app.bsky.actor.getPreferences({}, options);
            const savedFeeds = update(parseBskyPreferences(data.preferences).savedFeeds);
            if (savedFeeds === false) return false as const;
            await this.app.bsky.actor.putPreferences(
                { preferences: replaceSavedFeeds(data.preferences, savedFeeds) },
                options,
            );
            return savedFeeds;
        }, options);
    }

    async upsertProfile(
        update: (
            existing: AppBskyActorProfile.Record | undefined,
        ) => Promise<Omit<AppBskyActorProfile.Record, '$type'>>,
        options?: BskyRequestOptions,
    ) {
        const repo = this.assertDid;
        const collection = BskyType.ActorProfile;
        // Match SDK upsertProfile: retry InvalidSwap up to 5 times (6 attempts total).
        // Re-read and reapply the update after a concurrent write changes the record CID.
        // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/agent.ts
        for (let attempt = 0; ; attempt += 1) {
            try {
                const existing = await this.com.atproto.repo
                    .getRecord({ repo, collection, rkey: 'self' }, options)
                    .catch((error: unknown) => {
                        if (error instanceof BskyXrpcError && error.error === BskyErrorCode.RecordNotFound)
                            return undefined;
                        throw error;
                    });
                const value = existing?.data.value;
                if (value !== undefined && !isBsky.actorProfile(value)) throw new Error('Invalid Bsky profile record');
                const record = await update(value);
                await this.com.atproto.repo.putRecord(
                    {
                        repo,
                        collection,
                        rkey: 'self',
                        record: { ...record, $type: collection },
                        swapRecord: existing?.data.cid ?? null,
                    },
                    options,
                );
                return;
            } catch (error) {
                if (!(error instanceof BskyXrpcError) || error.error !== BskyErrorCode.InvalidSwap || attempt >= 5)
                    throw error;
            }
        }
    }
}
