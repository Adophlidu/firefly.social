import { CACHE_AGE_INDEFINITE_ON_DISK } from '@dimensiondev/constants/static';
import { AttachmentType, type SocialSource, Source } from '@dimensiondev/enums';
import type { NextRequestContext } from '@dimensiondev/types';
import { compose } from '@dimensiondev/utils/compose';
import { removeCombiningCharacters } from '@dimensiondev/utils/removeCombiningCharacters';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import dayjs from 'dayjs';
import { ImageResponse } from 'next/og.js';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import { createProxyImageResponse } from '#/helpers/createProxyImageResponse.js';
import { fetchImageAsBase64 } from '#/helpers/fetchAvatarAsBase64.js';
import { getDefaultOgImageUrl } from '#/helpers/getDefaultOgImageUrl.js';
import { getImageMetaFromUrl } from '#/helpers/getImageMetaFromUrl.js';
import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { getPublicUrl } from '#/helpers/getPublicUrl.js';
import { getSharerHandle } from '#/helpers/getSharerHandle.js';
import { OG_FALLBACK_AVATAR, OgImage as Image } from '#/helpers/og/OgImage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import type { Attachment, Post } from '#/providers/types/SocialMedia.js';
import { SocialSourceSchema } from '#/schemas/Source.js';
import { getSatoriFonts } from '#/services/getSatoriFonts.js';

const OG_FONT_FAMILY = ['Inter', 'Noto Sans Symbols 2'];

const BskySVG = getPublicUrl('/svg/bsky-circle.svg');
const FarcasterSVG = getPublicUrl('/svg/farcaster.svg');
const LensSVG = getPublicUrl('/svg/lens.svg');
const OGBackgroundSVG = getPublicUrl('/svg/og-background.svg');
const TwitterSVG = getPublicUrl('/svg/x-circle-light.svg');
const SharerBackgroundSVG = getPublicUrl('/svg/sharer-background.svg');

function resolveSourceIcon(source: SocialSource) {
    return {
        [Source.Farcaster]: FarcasterSVG,
        [Source.Lens]: LensSVG,
        [Source.Twitter]: TwitterSVG,
        [Source.Bsky]: BskySVG,
    }[source];
}

function resolveAttachmentsSrc(asset?: Attachment) {
    if (!asset) return null;

    switch (asset.type) {
        case AttachmentType.Image:
            return asset.uri;
        case AttachmentType.Video:
        case AttachmentType.AnimatedGif:
            return asset.coverUri;
        case AttachmentType.Audio:
        case AttachmentType.Poll:
        case AttachmentType.Unknown:
            return null;
        default:
            safeUnreachable(asset.type);
            return null;
    }
}

function getCompactImageSize(width: number, height: number) {
    const aspectRatio = width / height;

    if (aspectRatio > 1.2) {
        const maxWidth = 364;
        const maxHeight = 273;
        const scale = Math.min(maxWidth / width, maxHeight / height);
        return {
            width: Math.round(width * scale),
            height: Math.round(height * scale),
            maxWidth,
            maxHeight,
        };
    }

    if (aspectRatio < 0.8) {
        const maxWidth = 252;
        const maxHeight = 336;
        const scale = Math.min(maxWidth / width, maxHeight / height);
        return {
            width: Math.round(width * scale),
            height: Math.round(height * scale),
            maxWidth,
            maxHeight,
        };
    }

    const maxSize = 252;
    const scale = Math.max(width, height) === 0 ? 1 : maxSize / Math.max(width, height);
    return {
        width: Math.round(width * scale),
        height: Math.round(height * scale),
        maxWidth: maxSize,
        maxHeight: maxSize,
    };
}

async function AttachmentImage({ src }: { src: string }) {
    const [imageMeta, base64] = await Promise.all([getImageMetaFromUrl(src), fetchImageAsBase64(src)]);
    if (!imageMeta || !base64) return null;

    const maxSize = 280;
    const { width, height } = imageMeta;
    const scale = Math.max(width, height) === 0 ? 1 : maxSize / Math.max(width, height);
    const scaledWidth = Math.round(width * scale);
    const scaledHeight = Math.round(height * scale);

    return (
        <div
            style={{
                display: 'flex',
                position: 'absolute',
                top: '-16px',
                right: '80px',
                width: `${maxSize}px`,
                height: `${maxSize}px`,
                alignItems: 'flex-start',
                justifyContent: 'center',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    position: 'relative',
                    width: `${scaledWidth}px`,
                    height: `${scaledHeight}px`,
                }}
            >
                <div
                    style={{
                        position: 'absolute',
                        top: '-24px',
                        height: '24px',
                        left: '24px',
                        background: '#C7CAFF',
                        width: `${scaledWidth - 24}px`,
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        width: '24px',
                        right: '-24px',
                        background: '#C7CAFF',
                        height: `${scaledHeight - 24}px`,
                    }}
                />
                <Image
                    src={base64}
                    alt="image"
                    style={{
                        width: '100%',
                        height: '100%',
                    }}
                />
            </div>
        </div>
    );
}

async function CompactAttachmentImage({ src }: { src: string }) {
    const [imageMeta, base64] = await Promise.all([getImageMetaFromUrl(src), fetchImageAsBase64(src)]);
    if (!imageMeta || !base64) return null;

    const { width, height } = imageMeta;
    const { width: scaledWidth, height: scaledHeight, maxWidth, maxHeight } = getCompactImageSize(width, height);

    return (
        <div
            style={{
                display: 'flex',
                position: 'absolute',
                top: '-40px',
                right: '56px',
                width: `${maxWidth}px`,
                height: `${maxHeight}px`,
                alignItems: 'flex-start',
                justifyContent: 'center',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    position: 'relative',
                    width: `${scaledWidth}px`,
                    height: `${scaledHeight}px`,
                }}
            >
                <div
                    style={{
                        position: 'absolute',
                        top: '-24px',
                        height: '24px',
                        left: '24px',
                        background: '#C7CAFF',
                        width: `${scaledWidth - 24}px`,
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        width: '24px',
                        right: '-24px',
                        background: '#C7CAFF',
                        height: `${scaledHeight - 24}px`,
                    }}
                />
                <Image
                    src={base64}
                    alt="image"
                    style={{
                        width: '100%',
                        height: '100%',
                    }}
                />
            </div>
        </div>
    );
}

async function PostOpenGraphImage({ post, sharerHandle }: { post: Post; sharerHandle?: string | null }) {
    const src = resolveAttachmentsSrc(post.metadata.content?.asset);
    const content = (post.metadata.content?.content ?? '')
        .split('\n')
        .map((x) => x.trim())
        .join('\n');

    const originalContent = post.metadata.content?.content ?? '';
    const isCompactLayout = originalContent.length < 50;

    const avatarBase64 = await fetchImageAsBase64(post.author.pfp, OG_FALLBACK_AVATAR);

    return (
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                background: '#fff',
                padding: '25px',
                position: 'relative',
                fontFamily: OG_FONT_FAMILY.join(','),
            }}
        >
            <Image
                src={OGBackgroundSVG}
                alt="og-background"
                style={{ position: 'absolute', top: 0, left: 0, width: '1200px', height: '630px' }}
                width={1200}
                height={630}
            />

            {sharerHandle ? (
                <div
                    style={{
                        display: 'flex',
                        position: 'absolute',
                        top: '67px',
                        left: '78px',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '48px',
                        paddingLeft: '24px',
                        paddingRight: '24px',
                        backgroundImage: `url(${SharerBackgroundSVG})`,
                        backgroundSize: '100% 100%',
                        backgroundRepeat: 'no-repeat',
                    }}
                >
                    <div
                        style={{
                            fontSize: '20px',
                            fontWeight: 700,
                            color: '#ffffff',
                            fontFamily: OG_FONT_FAMILY.join(','),
                            display: 'flex',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        Shared by @{sharerHandle}
                    </div>
                </div>
            ) : null}

            {isCompactLayout ? (
                <div
                    style={{
                        position: 'absolute',
                        display: 'flex',
                        top: '91px',
                        left: '80px',
                        width: '766px',
                        height: '456px',
                        alignItems: 'flex-end',
                        flexDirection: 'column',
                        textAlign: 'left',
                        justifyContent: 'flex-end',
                        padding: '56px',
                        boxSizing: 'border-box',
                    }}
                >
                    {src ? await CompactAttachmentImage({ src }) : null}

                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            gap: '24px',
                            width: '100%',
                        }}
                    >
                        <div style={{ display: 'flex', position: 'relative', width: '120px' }}>
                            <Image
                                src={avatarBase64}
                                alt="pfp"
                                style={{
                                    width: '120px',
                                    height: '120px',
                                    borderRadius: '100%',
                                    objectFit: 'cover',
                                }}
                            />
                            <Image
                                src={resolveSourceIcon(post.source)}
                                style={{ width: '32px', height: '32px', position: 'absolute', bottom: 0, right: 0 }}
                                alt="source"
                            />
                        </div>
                        <div
                            style={{
                                fontSize: '28px',
                                lineHeight: '28px',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '100%',
                            }}
                        >
                            {post.author.displayName}
                        </div>
                        <div
                            style={{
                                fontSize: '24px',
                                fontWeight: 400,
                                color: '#767676',
                                lineHeight: '24px',
                            }}
                        >
                            {dayjs(post.timestamp).format('hh:mm A · UTC · MMM D YYYY')}
                        </div>
                        {content ? (
                            <div
                                style={{
                                    display: 'flex',
                                    whiteSpace: 'pre-line',
                                    wordWrap: 'break-word',
                                    fontSize: '24px',
                                    lineHeight: '32px',
                                    width: '100%',
                                }}
                            >
                                {removeCombiningCharacters(content)}
                            </div>
                        ) : null}
                    </div>
                </div>
            ) : (
                <div
                    style={{
                        position: 'absolute',
                        display: 'flex',
                        top: '91px',
                        left: '80px',
                        padding: '56px',
                        boxSizing: 'border-box',
                        width: '766px',
                        alignItems: src ? 'flex-start' : 'center',
                        flexDirection: 'column',
                        textAlign: src ? 'left' : 'center',
                    }}
                >
                    {src ? await AttachmentImage({ src }) : null}

                    <div style={{ display: 'flex', position: 'relative', width: '120px' }}>
                        <Image
                            src={avatarBase64}
                            alt="pfp"
                            style={{
                                width: '120px',
                                height: '120px',
                                borderRadius: '100%',
                                objectFit: 'cover',
                            }}
                        />
                        <Image
                            src={resolveSourceIcon(post.source)}
                            style={{ width: '32px', height: '32px', position: 'absolute', bottom: 0, right: 0 }}
                            alt="source"
                        />
                    </div>
                    <div
                        style={{
                            fontSize: '28px',
                            lineHeight: '28px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: src ? '308px' : '100%',
                            paddingTop: '24px',
                            paddingBottom: '6px',
                        }}
                    >
                        {post.author.displayName}
                    </div>
                    <div
                        style={{
                            fontSize: '24px',
                            fontWeight: 400,
                            color: '#767676',
                            paddingTop: '6px',
                            paddingBottom: '20px',
                            lineHeight: '24px',
                        }}
                    >
                        {dayjs(post.timestamp).format('hh:mm A · UTC · MMM D YYYY')}
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            whiteSpace: 'pre-line',
                            wordWrap: 'break-word',
                            height: '116px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontSize: '24px',
                            paddingTop: '20px',
                            lineHeight: '32px',
                            width: '100%',
                            lineClamp: 3,
                        }}
                    >
                        {removeCombiningCharacters(content)}
                    </div>
                </div>
            )}
        </div>
    );
}

const ParamsSchema = z.object({
    postId: z.string().optional(),
    source: SocialSourceSchema,
});

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest, context?: NextRequestContext) => {
    const { postId, source } = await getParamsWithZodSchema(ParamsSchema, context);
    if (!postId || !source) return createProxyImageResponse(getDefaultOgImageUrl());

    const post = await resolveSocialMediaProvider(source).getPostById(postId);
    if (!post) return createProxyImageResponse(getDefaultOgImageUrl());

    const sharerHandle = await getSharerHandle(request.nextUrl.searchParams.get('sid'));

    try {
        return new ImageResponse(await PostOpenGraphImage({ post, sharerHandle }), {
            width: 1200,
            height: 630,
            headers: {
                'Cache-Control': CACHE_AGE_INDEFINITE_ON_DISK,
                'X-Robots-Tag': 'noindex',
            },
            fonts: await getSatoriFonts(OG_FONT_FAMILY),
        });
    } catch {
        // Satori/font/media failures used to surface as GSC 5xx; share cards keep a fallback.
        return createProxyImageResponse(getDefaultOgImageUrl());
    }
});
