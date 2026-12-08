import { AttachmentType, FileMimeType, PostType, Source } from '@dimensiondev/enums';
import dayjs from 'dayjs';
import { first, last, maxBy } from 'lodash-es';

import { TWEET_REGEX } from '#/constants/regexp.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { getEmbedUrls } from '#/helpers/getEmbedUrls.js';
import { unwrapKooTweet } from '#/providers/koo/extractKooTimeline.js';
import { formatTwitterProfileFromKoo } from '#/providers/koo/formatTwitterProfileFromKoo.js';
import type { KooMediaEntity, KooTweet, KooUrlEntity } from '#/providers/types/Koo.js';
import type { Attachment, Post } from '#/providers/types/SocialMedia.js';

function expandUrls(text: string, urls: KooUrlEntity[] | undefined): string {
    return (urls ?? []).reduce((acc, url) => {
        if (!url.url || !url.expanded_url) return acc;
        return acc.replaceAll(url.url, url.expanded_url);
    }, text);
}

function stripMediaUrls(text: string, media: KooMediaEntity[] | undefined): string {
    return (media ?? []).reduce((acc, item) => (item.url ? acc.replaceAll(item.url, '') : acc), text).trim();
}

function formatKooMedia(media: KooMediaEntity): Attachment | null {
    switch (media.type) {
        case 'photo':
            return { type: AttachmentType.Image, uri: media.media_url_https };
        case 'animated_gif': {
            const uri = first(media.video_info?.variants)?.url ?? media.media_url_https;
            return { type: AttachmentType.AnimatedGif, uri, coverUri: media.media_url_https };
        }
        case 'video': {
            const variants = (media.video_info?.variants ?? []).filter((variant) => Boolean(variant?.url));
            const m3u8 = variants.find(
                (variant) =>
                    variant.content_type?.toLowerCase() === 'application/x-mpegurl' ||
                    variant.url.toLowerCase().includes('.m3u8'),
            )?.url;
            const mp4 = variants.filter((variant) => variant.content_type?.toLowerCase() === FileMimeType.MP4);
            const uri = m3u8 || maxBy(mp4, (variant) => variant.bitrate ?? 0)?.url || first(variants)?.url;
            if (!uri) return null;
            return { type: AttachmentType.Video, uri, coverUri: media.media_url_https };
        }
        default:
            return null;
    }
}

function getRetweetedTweet(tweet: KooTweet): KooTweet | null {
    return unwrapKooTweet(tweet.retweeted_status_result?.result ?? tweet.legacy.retweeted_status_result?.result);
}

export function formatTwitterPostFromKoo(tweet: KooTweet): Post {
    const retweeted = getRetweetedTweet(tweet);
    if (retweeted) {
        return {
            ...formatTwitterPostFromKoo(retweeted),
            type: PostType.Mirror,
            hasMirrored: true,
        };
    }

    const { legacy } = tweet;
    const quoted = unwrapKooTweet(tweet.quoted_status_result?.result);
    const author = tweet.core?.user_results?.result
        ? formatTwitterProfileFromKoo(tweet.core.user_results.result)
        : createDummyProfile(Source.Twitter);

    const media = legacy.extended_entities?.media ?? legacy.entities?.media ?? [];
    const attachments = media.map(formatKooMedia).filter((attachment): attachment is Attachment => attachment !== null);

    const quoteOn = quoted ? formatTwitterPostFromKoo(quoted) : undefined;
    let content = stripMediaUrls(
        expandUrls(tweet.note_tweet?.note_tweet_results?.result?.text || legacy.full_text, legacy.entities?.urls),
        media,
    );
    let oembedUrls = getEmbedUrls(content, []);
    if (quoteOn) {
        const quoteUrls = oembedUrls.filter((url) => url.match(TWEET_REGEX)?.[3] === quoteOn.postId);
        quoteUrls.forEach((url) => {
            content = content.replaceAll(url, '');
            oembedUrls = oembedUrls.filter((item) => item !== url);
        });
        content = content.trim();
    }

    const isReply = Boolean(legacy.in_reply_to_status_id_str);
    const isQuote = Boolean(quoteOn || legacy.is_quote_status);

    return {
        publicationId: tweet.rest_id,
        postId: tweet.rest_id,
        parentPostId: legacy.in_reply_to_status_id_str,
        type: isReply ? PostType.Comment : isQuote ? PostType.Quote : PostType.Post,
        source: Source.Twitter,
        author,
        timestamp: dayjs(legacy.created_at).valueOf(),
        hasLiked: legacy.favorited,
        hasMirrored: legacy.retweeted,
        hasBookmarked: legacy.bookmarked,
        quoteOn,
        mentions: legacy.entities?.user_mentions?.map((mention) => ({
            ...createDummyProfile(Source.Twitter),
            profileId: mention.id_str ?? '',
            displayName: mention.name ?? mention.screen_name ?? '',
            handle: mention.screen_name ?? '',
            fullHandle: mention.screen_name ?? '',
        })),
        stats: {
            reactions: legacy.favorite_count,
            comments: legacy.reply_count,
            mirrors: legacy.retweet_count,
            quotes: legacy.quote_count,
            views: tweet.views?.count !== undefined ? Number(tweet.views.count) : undefined,
        },
        metadata: {
            locale: legacy.lang || 'en',
            content: {
                content,
                attachments,
                asset: attachments[0],
                oembedUrls,
                oembedUrl: last(oembedUrls),
            },
        },
    };
}
