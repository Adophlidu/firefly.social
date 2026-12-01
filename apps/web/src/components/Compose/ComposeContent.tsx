import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { AttachmentType, type SocialSource } from '@dimensiondev/enums';
import { RemoveButton } from '@dimensiondev/ui/RemoveButton';
import { cn } from '@dimensiondev/utils/cn';
import { last } from 'lodash-es';

import { ComposeImages } from '#/components/Compose/ComposeImages.js';
import { ComposeVideos } from '#/components/Compose/ComposeVideos.js';
import { Editor } from '#/components/Compose/Editor.js';
import { Placeholder } from '#/components/Compose/Placeholder.js';
import { PollCreatorCard } from '#/components/Poll/PollCreatorCard.js';
import { ImageAsset } from '#/components/Posts/ImageAsset.js';
import { PostLinksInCompose } from '#/components/Posts/PostLinks.js';
import { Quote } from '#/components/Posts/Quote.js';
import { Reply } from '#/components/Posts/Reply.js';
import { resolveEmbedMediaType } from '#/helpers/resolveEmbedMediaType.js';
import { sanitizeDStorageUrl } from '#/helpers/sanitizeDStorageUrl.js';
import { useComposeModalContext } from '#/modals/ComposeModal/context.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { CompositePost } from '#/types/compose.js';

interface ComposeContentProps {
    post: CompositePost;
}

export function ComposeContent(props: ComposeContentProps) {
    const { type, cursor, removeUrl } = useComposeStateStore();

    const { id, parentPost, images, videos, urls, poll, availableSources, chars } = props.post;

    // in reply and quote mode, there could be only one parent post
    const [, post] =
        Object.entries(parentPost).find(
            ([source, value]) => value && SORTED_SOCIAL_SOURCES.includes(source as SocialSource),
        ) ?? [];
    // Inline, the post being replied to is already on the page above the composer.
    const inline = useComposeModalContext().variant === 'inline';
    const replying = type === 'reply' && !!post && !inline;

    const imagesInUrl = urls.filter((url) => resolveEmbedMediaType(url) === AttachmentType.Image);
    const lastImageInUrl = last(imagesInUrl);

    return (
        <div className="relative flex flex-1 flex-col">
            {replying ? <Reply post={post} compositePost={props.post} /> : null}

            {!replying ? (
                cursor === id ? (
                    <Editor post={props.post} replying={replying} />
                ) : (
                    <Placeholder post={props.post} />
                )
            ) : null}

            {/* poll */}
            {poll ? <PollCreatorCard post={props.post} readonly={cursor !== props.post.id} /> : null}

            {/* image */}
            {images.length > 0 ? (
                <ComposeImages
                    className={cn('mt-2 grow overflow-hidden rounded-lg', {
                        'max-h-[288px]': images.length > 1 || !images.some((image) => image.isRpPayloadImage),
                    })}
                    postId={id}
                    images={images}
                />
            ) : null}

            {/* video */}
            {videos.length > 0 ? <ComposeVideos className="mt-2 grow" videos={videos} /> : null}

            {/* quote */}
            {type === 'quote' && post ? <Quote post={post} className="text-left" /> : null}

            {lastImageInUrl ? (
                <div className="relative mt-2 max-h-[288px] grow overflow-hidden rounded-lg">
                    <ImageAsset
                        className={'w-full cursor-pointer rounded-lg object-cover'}
                        width={1000}
                        height={1000}
                        src={sanitizeDStorageUrl(lastImageInUrl)}
                        alt={lastImageInUrl}
                        overSize
                    />
                    <RemoveButton className="absolute right-1 top-1 z-10" onClick={() => removeUrl(lastImageInUrl)} />
                </div>
            ) : null}

            <PostLinksInCompose
                urls={urls.filter((url) => !imagesInUrl.includes(url))}
                chars={chars}
                parentPost={post}
                source={post?.source ?? availableSources[0]}
                type={type}
            />
        </div>
    );
}
