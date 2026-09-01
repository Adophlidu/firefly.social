import { SORTED_MEDIA_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { FileMimeType, MediaSource, Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

import type { MediaObject, VideoMetadata } from '#/types/compose.js';
import type { PickedGif } from '#/types/gif.js';
import type { TwitterMediaResponse } from '#/types/twitter.js';

export function createLocalMediaObject(file: File, isRpPayloadImage = false): MediaObject {
    return {
        id: crypto.randomUUID(),
        file,
        mimeType: file.type,
        urls: {
            [MediaSource.Local]: URL.createObjectURL(file),
        },
        isRpPayloadImage,
    };
}

export function createVideoMediaObject(file: File, metadata?: VideoMetadata): MediaObject {
    return {
        id: crypto.randomUUID(),
        file,
        mimeType: file.type,
        urls: {
            [MediaSource.Local]: URL.createObjectURL(file),
        },
        ...metadata,
    };
}

const GIF_SOURCES_WITH_STILL_THUMB: MediaSource[] = [MediaSource.Klipy, MediaSource.Tenor];

export function createGifMediaObject(gif: PickedGif): MediaObject {
    return {
        id: gif.id.toString(),
        width: gif.images.original.width,
        height: gif.images.original.height,
        file: new File([], gif.title, { type: FileMimeType.GIF }),
        mimeType: FileMimeType.GIF,
        urls: {
            [gif.source]: gif.images.original.url,
        },
        thumb: GIF_SOURCES_WITH_STILL_THUMB.includes(gif.source as MediaSource) ? gif.images.preview.url : undefined,
        gifPlayerSlugs: gif.slugs,
    };
}

export function createS3MediaObject(url: string, media: MediaObject): MediaObject {
    return {
        ...media,
        urls: {
            [MediaSource.S3]: url,
        },
    };
}

export function createTwitterMediaObject(twitterRes: TwitterMediaResponse, media: MediaObject): MediaObject {
    return {
        ...media,
        file: twitterRes.file,
        mimeType: twitterRes.file.type,
        uploadIds: {
            [MediaSource.Twimg]: twitterRes.media_id_string,
        },
    };
}

function resolveMediaObjectBy(key: 'urls' | 'uploadIds') {
    return function (media: MediaObject | null, sources = SORTED_MEDIA_SOURCES) {
        if (!media) return '';
        // the first source that has a url will be used as the preview
        const source = sources.find((x) => !!media[key]?.[x]);
        return source ? (media[key]?.[source] ?? '') : '';
    };
}

export const resolveMediaObjectUrl = resolveMediaObjectBy('urls');

const resolveMediaObjectUploadId = resolveMediaObjectBy('uploadIds');

const resolveImageSources = createLookupTableResolver<SocialSource, MediaSource[]>(
    {
        [Source.Lens]: [MediaSource.IPFS, MediaSource.S3, MediaSource.Giphy, MediaSource.Klipy, MediaSource.Tenor],
        [Source.Farcaster]: [MediaSource.S3, MediaSource.Giphy, MediaSource.Klipy, MediaSource.Tenor],
        [Source.Twitter]: [MediaSource.Twimg],
        [Source.Bsky]: [MediaSource.S3, MediaSource.Giphy, MediaSource.Klipy, MediaSource.Tenor],
    },
    (source) => {
        throw new UnreachableError('source', source);
    },
);

const resolveVideoSources = createLookupTableResolver<SocialSource, MediaSource[]>(
    {
        [Source.Lens]: [MediaSource.S3],
        [Source.Farcaster]: [MediaSource.S3],
        [Source.Twitter]: [MediaSource.Twimg],
        [Source.Bsky]: [MediaSource.S3],
    },
    (source) => {
        throw new UnreachableError('source', source);
    },
);

export function resolveImageUrl(source: SocialSource, media: MediaObject | null) {
    return resolveMediaObjectUrl(media, resolveImageSources(source));
}

export function resolveVideoUrl(source: SocialSource, media: MediaObject | null) {
    return resolveMediaObjectUrl(media, resolveVideoSources(source));
}

export function resolveUploadId(source: SocialSource, media: MediaObject | null) {
    return resolveMediaObjectUploadId(media, resolveImageSources(source));
}
