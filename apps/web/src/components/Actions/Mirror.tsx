'use client';

import MirrorIcon from '@dimensiondev/assets/mirror.svg';
import MirrorLargeIcon from '@dimensiondev/assets/mirror-large.svg';
import QuoteDownIcon from '@dimensiondev/assets/quote-down.svg';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { Plural, Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { humanize } from '#/helpers/formatCommentCounts.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { stopEvent } from '#/helpers/stopEvent.js';
import { useAnonymousPostAvailability } from '#/hooks/useAnonymousPostAvailability.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useMirror } from '#/hooks/useMirror.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { useHasJoinedChannel } from '#/store/useJoinedChannelStore.js';

function getTooltipContent(source: SocialSource, shares: number) {
    if (shares === 0) {
        switch (source) {
            case Source.Lens:
                return <Trans id="mirror-tooltip-repost-or-quote">Repost or Quote</Trans>;
            case Source.Farcaster:
                return <Trans id="mirror-tooltip-recast-or-quote">Recast or Quote</Trans>;
            case Source.Twitter:
                return <Trans>Repost</Trans>;
            case Source.Bsky:
                return <Trans>Repost</Trans>;
            default:
                safeUnreachable(source);
                return null;
        }
    }

    switch (source) {
        case Source.Lens:
            return <Plural value={shares} one="Repost or Quote" other="Reposts or Quotes" />;
        case Source.Farcaster:
            return <Plural value={shares} one="Recast or Quote" other="Recasts or Quotes" />;
        case Source.Twitter:
            return <Trans>Repost</Trans>;
        case Source.Bsky:
            return <Trans>Repost</Trans>;
        default:
            safeUnreachable(source);
            return null;
    }
}

interface MirrorUIProps {
    shares: number;
    source: SocialSource;
    postId: string;
    disabled: boolean;
    mirrorDisabled: boolean;
    quoteDisabled: boolean;
    canUndoMirror: boolean;
    mirrorLoading: boolean;
    hasQuoted: boolean;
    hasMirrored: boolean;
    handleMirror: (unmirror?: boolean) => void;
    handleQuote: () => void;
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export const MirrorUI = memo<MirrorUIProps>(function Mirror({
    canUndoMirror,
    disabled,
    handleMirror,
    handleQuote,
    hasQuoted,
    hasMirrored,
    mirrorDisabled,
    mirrorLoading,
    onClick,
    quoteDisabled,
    shares,
    source,
}) {
    const mirrorActionText = useMemo(() => {
        switch (source) {
            case Source.Lens:
                return hasMirrored ? <Trans>Repost again</Trans> : <Trans>Repost</Trans>;
            case Source.Farcaster:
                return hasMirrored ? <Trans>Cancel Recast</Trans> : <Trans>Recast</Trans>;
            case Source.Twitter:
                return hasMirrored ? <Trans>Cancel Repost</Trans> : <Trans>Repost</Trans>;
            case Source.Bsky:
                return hasMirrored ? <Trans>Cancel Repost</Trans> : <Trans>Repost</Trans>;
            default:
                safeUnreachable(source);
                return null;
        }
    }, [source, hasMirrored]);

    const allDisabled = mirrorDisabled && quoteDisabled;

    return (
        <MoreActionMenu
            className="z-10"
            source={source}
            loginRequired={false}
            menuOnClick={stopEvent}
            menuButton={
                <HeadlessMenuButton
                    disabled={allDisabled}
                    className={classNames(
                        'relative flex w-min items-center text-second hover:text-secondarySuccess md:space-x-2',
                        !!disabled || allDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                        {
                            'text-secondarySuccess': hasMirrored,
                        },
                    )}
                    aria-label="Repost"
                    onClick={onClick}
                >
                    <Tooltip
                        disabled={disabled || mirrorLoading || allDisabled}
                        placement="top"
                        content={
                            <span>
                                {shares ? humanize(shares) : null} {getTooltipContent(source, shares)}
                            </span>
                        }
                    >
                        <span className="inline-flex size-7 items-center justify-center rounded-full hover:bg-secondarySuccess/[.20]">
                            {mirrorLoading ? (
                                <LoadingIcon className="text-second" size={16} />
                            ) : (
                                <MirrorIcon
                                    width={16}
                                    height={16}
                                    className={hasMirrored || hasQuoted ? 'text-secondarySuccess' : ''}
                                />
                            )}
                        </span>
                    </Tooltip>
                </HeadlessMenuButton>
            }
        >
            <MenuGroup anchor="bottom start">
                <MenuItem>
                    {({ close }) => (
                        <MenuButton
                            disabled={mirrorDisabled}
                            className="w-full"
                            onClick={() => {
                                close();
                                handleMirror();
                            }}
                        >
                            <MirrorLargeIcon
                                width={18}
                                height={18}
                                className={classNames({
                                    'text-secondarySuccess': hasMirrored && !mirrorDisabled,
                                })}
                            />
                            <span
                                className={classNames(
                                    'font-bold leading-[22px]',
                                    hasMirrored && !mirrorDisabled ? 'text-secondarySuccess' : 'text-main',
                                )}
                            >
                                {mirrorDisabled ? <Trans>Mirror disabled</Trans> : mirrorActionText}
                            </span>
                        </MenuButton>
                    )}
                </MenuItem>

                {canUndoMirror ? (
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                className="w-full"
                                onClick={() => {
                                    close();
                                    handleMirror(true);
                                }}
                            >
                                <MirrorLargeIcon width={18} height={18} className="text-danger" />
                                <span className="font-bold leading-[22px] text-danger">
                                    <Trans>Undo repost</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                ) : null}

                <MenuItem>
                    {({ close }) => (
                        <MenuButton
                            className="w-full"
                            disabled={quoteDisabled}
                            onClick={() => {
                                close();
                                handleQuote();
                            }}
                        >
                            <QuoteDownIcon width={17} height={17} />
                            <span className="font-bold leading-[22px] text-main">
                                {quoteDisabled ? <Trans>Quote posts disabled</Trans> : <Trans>Quote post</Trans>}
                            </span>
                        </MenuButton>
                    )}
                </MenuItem>
            </MenuGroup>
        </MoreActionMenu>
    );
});

interface MirrorProps {
    shares?: number;
    source: SocialSource;
    postId: string;
    disabled?: boolean;
    post: Post;
}

export const Mirror = memo<MirrorProps>(function Mirror({ shares = 0, source, disabled = false, post }) {
    const profile = useCurrentProfile(source);

    const isLogin = !!profile?.profileId;
    const mirrored = !!post.hasMirrored;

    const canUndoMirror = post.source === Source.Lens && mirrored && post.publicationId !== post.postId;
    const [{ loading }, handleMirror] = useMirror(post);

    const { canPost, sources } = useAnonymousPostAvailability();
    const anonymousPostEnabled = !isLogin && canPost && sources.includes(source);

    // A club-gated repost/quote unblocks the moment the user joins the club,
    // ahead of the Lens indexer catching up (FW-7831).
    const repostClubJoined = useHasJoinedChannel(
        profile?.profileId,
        post.repostRestriction?.clubGated ? post.repostRestriction.clubAddress : undefined,
    );

    const mirrorDisabled = post.canMirror === false && !!profile && !repostClubJoined;
    const quoteDisabled =
        post.canQuote === false &&
        !!profile &&
        (post.source !== Source.Bsky || !isSameProfile(post.author, profile)) &&
        !repostClubJoined;
    const allDisabled = mirrorDisabled && quoteDisabled;

    const onClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
        event.stopPropagation();
        if (allDisabled) return;

        if (!isLogin && !loading && !anonymousPostEnabled) {
            event.preventDefault();
            openLoginModalWithGuard({ source: post.source });
            return;
        }
    };

    const handleQuote = () => {
        openComposeModal({
            type: 'quote',
            post,
            source,
            channel: post.channel,
            isAnonymous: anonymousPostEnabled,
        });
    };

    // Both repost and quote are blocked by the post's rules: the icon is inert
    // and clicking surfaces a clear hint instead of silently doing nothing.
    if (allDisabled) {
        return (
            <Tooltip placement="top" content={<Trans>Reposts are restricted for this post.</Trans>}>
                <button
                    aria-label="Repost"
                    className="inline-flex size-7 cursor-not-allowed items-center justify-center rounded-full text-second opacity-50 hover:bg-secondarySuccess/[.20]"
                    onClick={(event) => {
                        event.stopPropagation();
                        event.preventDefault();
                        enqueueWarningMessage(<Trans>Reposts are restricted for this post.</Trans>);
                    }}
                >
                    <MirrorIcon width={16} height={16} />
                </button>
            </Tooltip>
        );
    }

    return (
        <MirrorUI
            shares={shares}
            source={source}
            postId={post.postId}
            disabled={disabled}
            mirrorDisabled={mirrorDisabled}
            quoteDisabled={quoteDisabled}
            canUndoMirror={canUndoMirror}
            mirrorLoading={loading}
            handleMirror={handleMirror}
            onClick={onClick}
            handleQuote={handleQuote}
            hasQuoted={!!post.hasQuoted}
            hasMirrored={!!post.hasMirrored}
        />
    );
});
