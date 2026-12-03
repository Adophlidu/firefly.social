'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { SUPPORTED_MULTIPLE_EMBED_SOURCES, SUPPORTED_PREVIEW_MEDIA_TYPES } from '@dimensiondev/constants/computed';
import { IMAGE_KIT_ATTACHMENT } from '@dimensiondev/constants/static';
import { AttachmentType } from '@dimensiondev/enums';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { MusicIcon } from '@dimensiondev/icons/MusicIcon';
import { PlayIcon } from '@dimensiondev/icons/PlayIcon';
import { ImageCarousel } from '@dimensiondev/ui/ImageCarousel';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { first } from 'lodash-es';
import { memo, type SyntheticEvent, useCallback, useMemo } from 'react';

import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import { MediaLinkTile } from '#/components/Posts/MediaLinkTile.js';
import { SingleImage } from '#/components/Posts/SingleImage.js';
import { VideoAsset } from '#/components/Posts/VideoAsset.js';
import { VideoSwiper } from '#/components/Posts/VideoSwiper.js';
import { WithPreviewLink } from '#/components/Posts/WithPreviewLink.js';
import { dynamic } from '#/esm/dynamic.js';
import { formatImageUrl } from '#/helpers/formatImageUrl.js';
import type { PostMediaLinks } from '#/helpers/getPostMediaLinks.js';
import { GALLERY_MEDIA_TYPES } from '#/helpers/getPostPreviewAttachments.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import type { Attachment, Post } from '#/providers/types/SocialMedia.js';

const Audio = dynamic(() => import('#/components/Posts/Audio.js').then((module) => module.Audio), { ssr: false });

// Above this many images a post scrolls them horizontally in one row
const MAX_GRID_IMAGES = 4;

type MediaItem =
    | { type: 'attachment'; attachment: Attachment; /** Index in the preview modal. */ index: number }
    | { type: 'link'; url: string };

const getClass = (size: number) => {
    if (size === 1) {
        return {
            aspect: 'aspect-w-16 aspect-h-10',
            row: 'grid-cols-1 grid-rows-1',
        };
    } else if (size >= 5) {
        return {
            aspect: 'aspect-square',
            row: 'grid-cols-3',
        };
    } else if (size === 2) {
        return {
            aspect: 'aspect-w-16 aspect-h-12',
            row: 'grid-cols-2 grid-rows-1',
        };
    } else if (size > 2) {
        return {
            aspect: 'aspect-w-16 aspect-h-12',
            row: 'grid-cols-2 grid-rows-2',
        };
    }
    return {
        aspect: '',
        row: '',
    };
};

// A photo link takes its name from the image's alt text; without one it needs a fallback name.
function getPhotoLinkLabel(post: Post, attachment: Attachment, index: number) {
    if (attachment.type !== AttachmentType.Image || attachment.alt?.trim()) return;
    const handle = post.author.handle;
    if (handle) return t`Photo by @${handle}`;
    const n = index + 1;
    return t`Photo ${n}`;
}

// A video or GIF link needs an accessible name similar to photos.
function getMediaLinkLabel(post: Post, attachment: Attachment, index: number) {
    if (attachment.type === AttachmentType.Image) {
        return getPhotoLinkLabel(post, attachment, index);
    }
    const alt = attachment.alt?.trim();
    if (alt) return alt;
    if (attachment.type === AttachmentType.Video) {
        const handle = post.author.handle;
        if (handle) return t`Video by @${handle}`;
        const n = index + 1;
        return t`Video ${n}`;
    }
    if (attachment.type === AttachmentType.AnimatedGif) {
        const handle = post.author.handle;
        if (handle) return t`GIF by @${handle}`;
        const n = index + 1;
        return t`GIF ${n}`;
    }
    return;
}

interface AttachmentsProps {
    post: Post;
    attachments: Attachment[];
    isQuote?: boolean;
    isDetail?: boolean;
    minimal?: boolean;
    /** Video-player links laid out with the media, counted like images. */
    mediaLinks?: PostMediaLinks;
}

interface AttachmentGridItemProps {
    post: Post;
    attachment: Attachment;
    index: number;
    minimal: boolean;
    isSoloImage: boolean;
}

// Renders a single grid attachment's WithPreviewLink + media as its own memoized
// component so the media element passed as `children` has a stable reference
// across parent re-renders instead of being recreated inline in a `.map()`.
const AttachmentGridItem = memo<AttachmentGridItemProps>(function AttachmentGridItem({
    post,
    attachment,
    index,
    minimal,
    isSoloImage,
}) {
    const uri = attachment.uri ?? '';
    const handleError = useCallback(
        ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
            currentTarget.src = uri;
        },
        [uri],
    );

    const media = useMemo(
        () =>
            attachment.type === AttachmentType.Image ? (
                <Image
                    className="h-full shrink-0 cursor-pointer rounded-lg object-cover"
                    loading="lazy"
                    fill={isSoloImage}
                    width={!isSoloImage ? (minimal ? 120 : 1000) : undefined}
                    height={!isSoloImage ? (minimal ? 120 : 1000) : undefined}
                    style={{
                        maxHeight: isSoloImage && minimal ? 288 : undefined,
                    }}
                    onError={handleError}
                    src={formatImageUrl(uri, IMAGE_KIT_ATTACHMENT)}
                    alt={attachment.alt ?? ''}
                />
            ) : (
                <div className="flex size-full overflow-hidden rounded-lg bg-black [&>div]:!size-full">
                    <VideoAsset
                        videoClassName="mini-video flex-1"
                        asset={attachment}
                        minimal={minimal}
                        source={post.source}
                    />
                </div>
            ),
        [attachment, handleError, isSoloImage, minimal, post.source, uri],
    );

    return (
        <WithPreviewLink
            post={post}
            index={index}
            disablePreview={!SUPPORTED_PREVIEW_MEDIA_TYPES.includes(attachment.type)}
            ariaLabel={getMediaLinkLabel(post, attachment, index)}
        >
            {media}
        </WithPreviewLink>
    );
});

export const Attachments = memo<AttachmentsProps>(function Attachments({
    attachments,
    post,
    isQuote = false,
    isDetail = false,
    minimal = false,
    mediaLinks,
}) {
    const videos = attachments.filter((a) => a.type === AttachmentType.Video);
    const video: Attachment | undefined = first(videos);
    const gifAttachments = attachments.filter((a) => a.type === AttachmentType.AnimatedGif);
    const imageAttachments = attachments.filter((x) => {
        if (video || gifAttachments.length > 1) return SUPPORTED_PREVIEW_MEDIA_TYPES.includes(x.type);
        return x.type === AttachmentType.Image;
    });
    const asset = imageAttachments[0];

    // Videos, GIFs and video-player links join the media row with images. They keep a fixed tile
    // width in a horizontal carousel — the image grid compresses cells and is too tight for players.
    const galleryAttachments = attachments.filter((x) => GALLERY_MEDIA_TYPES.includes(x.type));
    const linkUrls = minimal ? EMPTY_LIST : (mediaLinks?.mediaUrls ?? EMPTY_LIST);
    const isMixedMedia =
        !minimal &&
        galleryAttachments.length + linkUrls.length > 1 &&
        (linkUrls.length > 0 || galleryAttachments.some((x) => x.type !== AttachmentType.Image));

    const showCarousel =
        isMixedMedia ||
        (!minimal &&
            imageAttachments.length > MAX_GRID_IMAGES &&
            imageAttachments.every((x) => x.type === AttachmentType.Image));

    const attachmentsSnapshot =
        isDetail || showCarousel ? imageAttachments : imageAttachments.slice(0, minimal ? 4 : 9);
    const moreImageCount = isMixedMedia ? 0 : imageAttachments.length - attachmentsSnapshot.length; // If it is 0 or below, there are no more images

    const mediaItems: MediaItem[] = isMixedMedia
        ? [
              ...galleryAttachments.map((attachment, index) => ({ type: 'attachment' as const, attachment, index })),
              ...linkUrls.map((url) => ({ type: 'link' as const, url })),
          ]
        : attachmentsSnapshot.map((attachment, index) => ({ type: 'attachment' as const, attachment, index }));
    const queryUrls = mediaLinks?.queryUrls ?? EMPTY_LIST;

    const handleImageError = useCallback(
        (event: SyntheticEvent<HTMLImageElement>) => {
            if (!asset?.uri || event.currentTarget.src === asset.uri) {
                return;
            }
            event.currentTarget.src = asset.uri;
        },
        [asset],
    );

    const isSoloImage =
        !isMixedMedia &&
        !post?.metadata.content?.content &&
        attachmentsSnapshot.length === 1 &&
        attachmentsSnapshot[0].type === AttachmentType.Image;

    const singleAttachmentMedia = useMemo(
        () =>
            asset?.type === AttachmentType.Image ? (
                <div
                    className={cn({
                        'w-full': !minimal,
                        'w-[120px]': minimal,
                    })}
                >
                    <SingleImage
                        className="cursor-pointer rounded-lg object-cover"
                        width={minimal ? 120 : 1000}
                        height={minimal ? 120 : 1000}
                        knownWidth={asset.width}
                        knownHeight={asset.height}
                        onError={handleImageError}
                        src={formatImageUrl(asset.uri, IMAGE_KIT_ATTACHMENT)}
                        alt={asset.alt ?? ''}
                    />
                </div>
            ) : asset ? (
                <div
                    className={cn('overflow-hidden rounded-lg', {
                        'size-[120px] shrink-0 grow-0 basis-[120px]': minimal,
                        'w-full': !minimal,
                    })}
                >
                    <VideoAsset asset={asset} minimal={minimal} source={post.source} />
                </div>
            ) : null,
        [asset, handleImageError, minimal, post.source],
    );

    if (minimal && asset?.type === AttachmentType.Audio) {
        return (
            <div className="size-[120px]">
                {asset.coverUri ? (
                    <div className="relative">
                        <div className="absolute left-[calc(50%-16px)] top-[calc(50%-16px)] flex items-center justify-center rounded-xl bg-third p-2 text-lightTextMain">
                            <PlayIcon variant="filled" width={16} height={16} />
                        </div>
                        <Image
                            width={120}
                            height={120}
                            src={asset.coverUri}
                            className="size-[120px] max-w-none"
                            alt=""
                        />
                    </div>
                ) : (
                    <div className="flex size-[120px] flex-col items-center justify-center space-y-2 rounded-xl bg-secondaryMain px-[7.5px] py-4">
                        <span className="text-primaryBottom opacity-50">
                            <MusicIcon width={24} height={24} />
                        </span>
                        <span className="break-keep text-caption font-medium leading-[16px] text-secondary">
                            <Trans>Audio Cover</Trans>
                        </span>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div
            className={cn('flex flex-col gap-3 empty:hidden', {
                'w-[120px]': minimal,
                'mt-3': !minimal && !isQuote,
                'mt-2': isQuote,
            })}
        >
            {!isMixedMedia && attachmentsSnapshot.length === 1 && asset ? (
                <WithPreviewLink
                    post={post}
                    index={0}
                    disablePreview={!SUPPORTED_PREVIEW_MEDIA_TYPES.includes(asset.type)}
                    ariaLabel={getMediaLinkLabel(post, asset, 0)}
                >
                    {singleAttachmentMedia}
                </WithPreviewLink>
            ) : null}

            {showCarousel ? (
                <ImageCarousel
                    onClick={stopPropagation}
                    // Mixed media (videos / player links) needs a wide tile; image-only 5+ keeps the same size.
                    tileClassName={isMixedMedia ? 'h-[288px] w-[460px]' : 'h-[288px] w-[230px]'}
                    images={mediaItems.map((item, index) =>
                        item.type === 'link'
                            ? { id: `${index}-${item.url}`, src: '' }
                            : {
                                  id: `${index}-${item.attachment.uri}`,
                                  alt: item.attachment.alt,
                                  src:
                                      item.attachment.type === AttachmentType.Image
                                          ? formatImageUrl(item.attachment.uri, IMAGE_KIT_ATTACHMENT)
                                          : '',
                              },
                    )}
                    renderImage={(img, _, index) => {
                        const item = mediaItems[index];
                        if (item.type === 'link') return <MediaLinkTile url={item.url} queryUrls={queryUrls} />;
                        if (item.attachment.type !== AttachmentType.Image) {
                            return (
                                <AttachmentGridItem
                                    post={post}
                                    attachment={item.attachment}
                                    index={item.index}
                                    minimal={minimal}
                                    isSoloImage={false}
                                />
                            );
                        }
                        return (
                            <WithPreviewLink
                                post={post}
                                index={item.index}
                                ariaLabel={getMediaLinkLabel(post, item.attachment, item.index)}
                            >
                                {img}
                            </WithPreviewLink>
                        );
                    }}
                />
            ) : mediaItems.length > 1 ? (
                <div
                    className={cn(getClass(mediaItems.length)?.row ?? '', 'grid', minimal ? 'gap-1' : 'gap-2', {
                        'grid-flow-col': mediaItems.length === 3,
                        'size-[120px]': minimal && !isSoloImage,
                    })}
                >
                    {mediaItems.map((item, index) => {
                        const isLast = mediaItems.length === index + 1;
                        return (
                            <div
                                key={index}
                                className={cn(getClass(mediaItems.length).aspect, {
                                    'max-h-[288px]': (mediaItems.length === 2 || mediaItems.length === 4) && !minimal,
                                    'row-span-2 max-h-[288px]': mediaItems.length === 3 && index === 2,
                                    'max-h-[138px]': mediaItems.length === 3 && index !== 2 && !minimal,
                                    relative: isLast && moreImageCount > 0,
                                })}
                            >
                                {item.type === 'link' ? (
                                    <MediaLinkTile url={item.url} queryUrls={queryUrls} />
                                ) : (
                                    <AttachmentGridItem
                                        post={post}
                                        attachment={item.attachment}
                                        index={item.index}
                                        minimal={minimal}
                                        isSoloImage={isSoloImage}
                                    />
                                )}
                                {isLast && moreImageCount > 0 ? (
                                    <div className="absolute right-0 top-0 flex size-full items-center justify-center rounded-lg bg-mainLight/50 text-white">
                                        <div className={cn('font-bold', minimal ? 'text-medium' : 'text-2xl')}>
                                            +{moreImageCount + 1}
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            ) : null}
            {asset?.type === AttachmentType.Audio && !minimal ? (
                <Audio src={asset.uri} poster={asset.coverUri} artist={asset.artist} title={asset.title} />
            ) : null}
            {asset?.type === AttachmentType.Unknown && !minimal ? (
                <div className={cn('my-2')}>
                    <div
                        className={cn(
                            'flex items-center justify-between gap-1 rounded-lg border-primaryMain px-3 py-[6px] text-medium',
                            {
                                border: !minimal,
                            },
                        )}
                    >
                        <Trans>No preview found for shared link</Trans>

                        <Link
                            href={asset.uri}
                            className="flex items-center gap-1 text-highlight"
                            target="_blank"
                            rel="noreferrer noopener"
                        >
                            <ExternalLinkIcon width={16} height={16} />
                            <Trans>View Source</Trans>
                        </Link>
                    </div>
                </div>
            ) : null}
            {video && !minimal && !isMixedMedia ? (
                videos.length > 1 && SUPPORTED_MULTIPLE_EMBED_SOURCES.includes(post.source) ? (
                    <VideoSwiper videos={videos} source={post.source} />
                ) : (
                    <div className="w-full overflow-hidden rounded-lg">
                        <VideoAsset asset={video} minimal={minimal} source={post.source} />
                    </div>
                )
            ) : null}
            {!video && gifAttachments.length === 1 && !minimal && !isMixedMedia ? (
                <div className="w-full overflow-hidden rounded-lg">
                    <VideoAsset asset={gifAttachments[0]} minimal={minimal} source={post.source} />
                </div>
            ) : null}
        </div>
    );
});
