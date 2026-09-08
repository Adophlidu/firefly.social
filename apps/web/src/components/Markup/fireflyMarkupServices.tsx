'use client';

import { type SocialSource, Source } from '@dimensiondev/enums';
import type {
    CashtagInline,
    ChannelInline,
    HashtagInline,
    KnownMention,
    MentionInline,
    UrlInline,
} from '@dimensiondev/markup';
import type { MarkupLinkComponentProps, MarkupServices } from '@dimensiondev/ui/markupServices';
import { MentionLink } from '@dimensiondev/ui/MentionLink';
import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { ChannelTag } from '#/components/Markup/MarkupLink/ChannelTag.js';
import { ExternalLink } from '#/components/Markup/MarkupLink/ExternalLink.js';
import { Hashtag } from '#/components/Markup/MarkupLink/Hashtag.js';
import { MentionLinkWithQueryProfile } from '#/components/Markup/MarkupLink/MentionLinkWithQueryProfile.js';
import { SymbolTag } from '#/components/Markup/MarkupLink/SymbolTag.js';
import { TcoLink } from '#/components/Markup/MarkupLink/TcoLink.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { BIO_TWITTER_PROFILE_REGEX } from '#/constants/regexp.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isTcoLink } from '#/helpers/resolveTcoLink.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { getLensHandleFromMentionTitle } from '#/providers/lens/getLensHandleFromMentionTitle.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';

/** apps/web's confirm-leaving Link, styled like the old MarkupLink external links. */
export function FireflyMarkupLink({ href, title, className, children }: MarkupLinkComponentProps): ReactNode {
    return (
        <Link
            href={href}
            title={title ?? undefined}
            className={classNames('text-highlight hover:underline', className)}
            target="_blank"
            rel="noreferrer noopener"
            onClick={stopPropagation}
        >
            {children}
        </Link>
    );
}

function FireflyMention({ mention }: { mention: MentionInline }): ReactNode {
    const { source } = mention;
    if (!source) return mention.raw;

    // Not resolved against the source's mention list — look the profile up via the API.
    if (!mention.resolved) {
        return <MentionLinkWithQueryProfile source={source} handle={mention.handle} fallback={mention.raw} />;
    }

    const displayHandle = source === Source.Lens ? getLensHandleFromMentionTitle(mention.raw) : undefined;
    const handle = displayHandle ? displayHandle.toLowerCase() : mention.handle;
    const href =
        source === Source.Lens && displayHandle
            ? getProfileUrl({ ...createDummyProfile(Source.Lens), handle })
            : getProfileUrl({ source, handle });

    return (
        <ProfileTippy identity={{ source, id: handle }}>
            <MentionLink
                handle={handle}
                displayHandle={displayHandle ?? undefined}
                href={href}
                className="inline-block"
                LinkComponent={Link}
            />
        </ProfileTippy>
    );
}

export function postMentionFacets(post: Post | undefined): KnownMention[] | undefined {
    if (!post?.mentions?.length) return undefined;
    return post.mentions.map((mention) => ({
        handle: mention.handle,
        fullHandle: mention.fullHandle,
        source: mention.source,
        profileId: mention.profileId,
    }));
}

/** The bio's resolved mentions live on `profile.bioContext.mentions` ({ id: handle, source }). */
export function profileMentionFacets(profile: Profile | undefined): KnownMention[] | undefined {
    const mentions = profile?.bioContext?.mentions;
    if (!mentions?.length) return undefined;
    return mentions.map((identity): KnownMention => ({ handle: identity.id, source: identity.source as SocialSource }));
}

export interface FireflyMarkupServicesOptions {
    post?: Post;
    /** Cashtag / hashtag / channel source when there is no post (e.g. a profile bio). */
    source?: SocialSource;
}

/**
 * The apps/web {@link MarkupServices} — wires the MarkupLink tag components as
 * typed entity renderers: mentions (ProfileTippy + MentionLink, API fallback),
 * hashtags, channels, `$symbols`, `t.co` / `*.twitter` / external URLs, and the
 * confirm-leaving link.
 */
export function makeFireflyMarkupServices({ post, source }: FireflyMarkupServicesOptions = {}): MarkupServices {
    return {
        LinkComponent: FireflyMarkupLink,
        renderMention: (mention: MentionInline) => <FireflyMention mention={mention} />,
        renderHashtag: (hashtag: HashtagInline) => <Hashtag title={hashtag.raw} source={hashtag.source ?? undefined} />,
        renderChannel: (channel: ChannelInline) => (
            <ChannelTag title={channel.raw} source={channel.source ?? undefined} />
        ),
        renderCashtag: (cashtag: CashtagInline) => <SymbolTag title={cashtag.raw} source={source} />,
        renderUrl: (url: UrlInline) => {
            const withProtocol = /^https?:\/\//.test(url.raw) ? url.raw : `https://${url.raw}`;
            if (isTcoLink(withProtocol)) return <TcoLink title={withProtocol} post={post} />;
            const twitter = url.raw.match(BIO_TWITTER_PROFILE_REGEX);
            if (twitter) {
                return (
                    <FireflyMarkupLink href={getProfileUrl({ source: Source.Twitter, handle: twitter[1]! })}>
                        {url.raw}
                    </FireflyMarkupLink>
                );
            }
            return <ExternalLink title={url.raw} />;
        },
    };
}
