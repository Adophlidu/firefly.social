import type { BlobRef } from '@atproto/api';
import type { MediaSource, RestrictionType, SocialSource } from '@dimensiondev/enums';
import type { ImageCropState } from '@dimensiondev/ui/image-crop/cropMath';
import type { VideoMetadata } from '@dimensiondev/utils/getVideoMetadata';

import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { CompositePoll } from '#/providers/types/Poll.js';
import type { Channel, Post } from '#/providers/types/SocialMedia.js';
import type { Chars } from '#/types/chars.js';
import type { Frame } from '#/types/frame.js';
import type { KlipyPlayerSlugs } from '#/types/gif.js';
import type { OpenGraph } from '#/types/og.js';
import type { RedPacketPayload } from '#/types/rp.js';

export interface MediaObject {
    id: string;
    file: File;
    mimeType: string;
    urls?: Partial<Record<MediaSource, string>>;
    uploadIds?: Partial<Record<MediaSource, string>>;
    isRpPayloadImage?: boolean;
    // For bsky
    blobRef?: BlobRef;
    width?: number;
    height?: number;
    duration?: number;
    thumb?: string;
    /** KLIPY video file slugs, needed to build a playable Bluesky GIF embed. */
    gifPlayerSlugs?: KlipyPlayerSlugs;
    /** The uncropped upload, so re-editing starts from it instead of the cropped `file`. */
    originalFile?: File;
    crop?: ImageCropState;
}

export type { VideoMetadata };

export type ComposeType = 'compose' | 'quote' | 'reply';

// A recursive version of Post will cause typescript failed to infer the type of the final exports.
export type OrphanPost = Omit<
    Post,
    'embedPosts' | 'comments' | 'root' | 'commentOn' | 'quoteOn' | 'firstComment' | 'threads'
>;

// A composite post uses availableSources of the root post.
export interface CompositePost {
    id: string;

    // tracking the post id in specific platform if it's posted
    postId: Record<SocialSource, string | null>;
    postContentURI: Record<SocialSource, string | null>;
    // tracking the parent post in specific platform (runtime only)
    parentPost: Record<SocialSource, OrphanPost | null>;
    // tracking error
    postError: Record<SocialSource, Error | null>;

    // shared properties
    chars: Chars;
    restriction: RestrictionType;
    availableSources: SocialSource[];
    channel: Record<SocialSource, Channel | null>;
    // Anonymous post
    isAnonymous: boolean;

    // media objects
    videos: MediaObject[];
    images: MediaObject[];
    urls: string[];
    poll: CompositePoll | null;
    rpPayload: RedPacketPayload | null;
    // parsed frames from urls in chars
    frames: Frame[];
    // parsed open graphs from url in chars
    openGraphs: OpenGraph[];

    excludeReplyProfileIds?: string[];

    // Local publishing identity; never included in Lens post metadata.
    useFireflyLensAccount?: boolean;

    // Orb comment metadata — set when composing an Orb comment so the published
    // Lens root post carries machine-readable tags + protocol/position attributes.
    // The carrier names say `lpt1` for historical reasons but are protocol-
    // generic: Polymarket events send legacy `lpt1/*` tags, perps and token
    // pages send LTP-1 tags plus `ltp1.context` / `firefly.position` attributes.
    lpt1Tags?: string[];
    lpt1Attributes?: MetadataAttribute[];
}

export interface PostFunctionParams {
    type: ComposeType;
    compositePost: CompositePost;
    // keep CharTag.POST_LINK in readChars
    keepPostLinks?: boolean;
    signal?: AbortSignal;
}

export enum DraftPageTab {
    Draft = 'Draft',
    Scheduled = 'Scheduled',
}
