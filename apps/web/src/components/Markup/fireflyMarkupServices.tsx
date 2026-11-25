'use client';

import { type SocialSource, Source } from '@dimensiondev/enums';
import type {
    AddressInline,
    CashtagInline,
    ChannelInline,
    HashtagInline,
    KnownMention,
    MentionInline,
    TokenRefInline,
    UrlInline,
} from '@dimensiondev/markup';
import type { MarkupLinkComponentProps, MarkupServices } from '@dimensiondev/ui/markupServices';
import { MentionLink } from '@dimensiondev/ui/MentionLink';
import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { AddressTag } from '#/components/Markup/MarkupLink/AddressTag.js';
import { ChannelTag } from '#/components/Markup/MarkupLink/ChannelTag.js';
import { DomainTag } from '#/components/Markup/MarkupLink/DomainTag.js';
import { ExternalLink } from '#/components/Markup/MarkupLink/ExternalLink.js';
import { Hashtag } from '#/components/Markup/MarkupLink/Hashtag.js';
import { MentionLinkWithQueryProfile } from '#/components/Markup/MarkupLink/MentionLinkWithQueryProfile.js';
import { SymbolTag } from '#/components/Markup/MarkupLink/SymbolTag.js';
import { TcoLink } from '#/components/Markup/MarkupLink/TcoLink.js';
import { ToggleMore } from '#/components/Markup/MarkupLink/ToggleMore.js';
import { TokenRefTag } from '#/components/Markup/MarkupLink/TokenRefTag.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { BIO_TWITTER_PROFILE_REGEX, FULL_ENS_REGEXP, LENS_HANDLE_REGEXP } from '#/constants/regexp.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import { isTcoLink } from '#/helpers/resolveTcoLink.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { getLensHandleFromMentionTitle } from '#/providers/lens/getLensHandleFromMentionTitle.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';

/** The sentinel PostMarkup appends to a truncated post — renders the inline "Show more" toggle. */
const TOGGLE_MORE_TAG = '#SYSTOGGLEMORE';

/** apps/web's confirm-leaving Link, styled like the old MarkupLink external links. */
function FireflyMarkupLink({ href, title, className, children }: MarkupLinkComponentProps): ReactNode {
    return (
        <Link
            href={href}
            title={title ?? undefined}
            className={cn('text-highlight hover:underline', className)}
            target="_blank"
            rel="noreferrer noopener"
            onClick={stopPropagation}
        >
            {children}
        </Link>
    );
}

function FireflyMention({ mention, post }: { mention: MentionInline; post?: Post }): ReactNode {
    const { source } = mention;
    if (!source) return mention.raw;

    if (source === Source.Twitter && post?.isTruthSocial) {
        return (
            <MentionLink
                handle={mention.handle}
                href={`https://truthsocial.com/@${mention.handle}`}
                LinkComponent={Link}
            />
        );
    }

    // Not resolved against the source's mention list — look the profile up via the API.
    if (!mention.resolved) {
        return <MentionLinkWithQueryProfile source={source} handle={mention.handle} fallback={mention.raw} />;
    }

    // A Lens custom-namespace mention: its local name alone would link the global account.
    const customLensMention =
        source === Source.Lens && mention.profileId
            ? post?.mentions?.find((x) => x.profileId === mention.profileId && isCustomLensNamespace(x.namespace))
            : undefined;
    if (customLensMention) {
        return (
            <ProfileTippy identity={{ source, id: customLensMention.profileId.toLowerCase() }}>
                <MentionLink
                    handle={customLensMention.handle}
                    displayHandle={customLensMention.fullHandle}
                    href={getProfileUrl(customLensMention)}
                    className="inline-block"
                    LinkComponent={Link}
                />
            </ProfileTippy>
        );
    }

    const displayHandle = source === Source.Lens ? getLensHandleFromMentionTitle(mention.raw) : undefined;
    const handle = displayHandle ? displayHandle.toLowerCase() : mention.handle;
    const href =
        source === Source.Lens && displayHandle
            ? getProfileUrl({ ...createDummyProfile(Source.Lens), handle })
            : getProfileUrl({ source, handle });

    // Same component as the unresolved branch, so a refreshed profile flipping `resolved` does not remount it.
    return (
        <MentionLinkWithQueryProfile
            source={source}
            handle={mention.handle}
            fallback={mention.raw}
            resolved={{ id: handle, handle, displayHandle: displayHandle ?? undefined, href }}
        />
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
 * typed entity renderers: mentions (ProfileTippy + MentionLink, API fallback,
 * Truth Social), hashtags (+ the `#SYSTOGGLEMORE` toggle and channel-name tags),
 * channels, `$symbols`, addresses, `t.co` / `*.twitter` / `*.lens` / `*.eth` /
 * external URLs, and the confirm-leaving link.
 */
export function makeFireflyMarkupServices({ post, source }: FireflyMarkupServicesOptions = {}): MarkupServices {
    return {
        LinkComponent: FireflyMarkupLink,
        renderMention: (mention: MentionInline) => <FireflyMention mention={mention} post={post} />,
        renderHashtag: (hashtag: HashtagInline) => {
            if (hashtag.raw === TOGGLE_MORE_TAG) return post ? <ToggleMore post={post} /> : null;
            // A #tag that names one of the post's channels renders as that channel.
            const group = post?.groups?.find((entry) => entry.name === hashtag.raw);
            if (group) return <ChannelTag title={hashtag.raw} source={hashtag.source ?? source} id={group.id} />;
            return <Hashtag title={hashtag.raw} source={hashtag.source ?? undefined} />;
        },
        renderChannel: (channel: ChannelInline) => (
            <ChannelTag title={channel.raw} source={channel.source ?? undefined} />
        ),
        renderCashtag: (cashtag: CashtagInline) => <SymbolTag title={cashtag.raw} source={source} />,
        renderAddress: (address: AddressInline) => (
            <AddressTag title={address.raw} address={address.value} source={source} />
        ),
        renderTokenRef: (token: TokenRefInline) => (
            <TokenRefTag chain={token.chain} value={token.value} raw={token.raw} />
        ),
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
            if (LENS_HANDLE_REGEXP.test(url.raw)) {
                return (
                    <FireflyMarkupLink
                        href={getProfileUrl({ source: Source.Lens, handle: url.raw.replace('.lens', '') })}
                    >
                        {url.raw}
                    </FireflyMarkupLink>
                );
            }
            if (FULL_ENS_REGEXP.test(url.raw)) return <DomainTag title={url.raw} source={source} />;
            return <ExternalLink title={url.raw} />;
        },
    };
}
