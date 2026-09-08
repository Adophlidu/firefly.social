'use client';

import { Source } from '@dimensiondev/enums';
import type { ChannelInline, HashtagInline, KnownMention, MentionInline } from '@dimensiondev/markup';
import type { MarkupLinkComponentProps, MarkupServices } from '@dimensiondev/ui/markupServices';
import { MentionLink } from '@dimensiondev/ui/MentionLink';
import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { ChannelTag } from '#/components/Markup/MarkupLink/ChannelTag.js';
import { Hashtag } from '#/components/Markup/MarkupLink/Hashtag.js';
import { MentionLinkWithQueryProfile } from '#/components/Markup/MarkupLink/MentionLinkWithQueryProfile.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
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

    // No profileId means detectEntities did not match it against post.mentions — resolve via the API.
    if (mention.profileId === null) {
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

export interface FireflyMarkupServicesOptions {
    post?: Post;
    profile?: Profile;
}

/**
 * The apps/web {@link MarkupServices} — wires the MarkupLink tag components as
 * typed entity renderers. Built up per surface (post / bio / naked); this covers
 * mentions, hashtags, channels, and the confirm-leaving link.
 */
export function makeFireflyMarkupServices(_options: FireflyMarkupServicesOptions = {}): MarkupServices {
    return {
        LinkComponent: FireflyMarkupLink,
        renderMention: (mention: MentionInline) => <FireflyMention mention={mention} />,
        renderHashtag: (hashtag: HashtagInline) => <Hashtag title={hashtag.raw} source={hashtag.source ?? undefined} />,
        renderChannel: (channel: ChannelInline) => (
            <ChannelTag title={channel.raw} source={channel.source ?? undefined} />
        ),
    };
}
