'use client';

import { BackBar } from '@dimensiondev/campaign/components/BackBar';
import { useTranslations } from 'next-intl';
import { memo, type PointerEvent, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { campaignEvents, useAccountProfile, useLogin, useLoginState } from '#/app/wrapped-2026/campaign.js';
import { BrandMark } from '#/app/wrapped-2026/components/BrandMark.js';
import {
    SlideBlessing,
    SlideCategories,
    SlideCover,
    SlideLoss,
    SlideMarket,
    SlidePass,
    SlidePosts,
    SlideTopPost,
    SlideWinRate,
} from '#/app/wrapped-2026/components/slides.js';
import { WrappedDataContext } from '#/app/wrapped-2026/components/WrappedDataContext.js';
import { composeWithFriend } from '#/app/wrapped-2026/helpers/composeWithFriend.js';
import { saveShareCard, shareCardDataUrl } from '#/app/wrapped-2026/helpers/saveShareCard.js';
import { yearReviewShareUrl } from '#/app/wrapped-2026/helpers/yearReviewShare.js';
import { useImageReady } from '#/app/wrapped-2026/hooks/useImageReady.js';
import { useLitBulbs } from '#/app/wrapped-2026/hooks/useLitBulbs.js';
import { useOwnFireflyUid } from '#/app/wrapped-2026/hooks/useOwnFireflyUid.js';
import { useReveal } from '#/app/wrapped-2026/hooks/useReveal.js';
import { useYearReview } from '#/app/wrapped-2026/hooks/useYearReview.js';
import type { Friend } from '#/app/wrapped-2026/services/friends.js';
import type { YearReviewResult, YearReviewStep } from '#/app/wrapped-2026/services/yearReview.js';

/** Message key of each slide's name, read out when the slide changes. */
const SLIDE_TITLES = {
    cover: 'title',
    posts: 'posts.kicker',
    topPost: 'topPost.kicker',
    market: 'market.kicker',
    categories: 'categories.kicker',
    winRate: 'winRate.kicker',
    loss: 'loss.kicker',
    blessing: 'blessing.kicker',
    pass: 'pass.tip',
} as const;

type SlideId = keyof typeof SLIDE_TITLES;

/** Only the cover until the review is ready; then the pages the API does not ask to skip. */
function getSlides(review: YearReviewResult | null): SlideId[] {
    if (!review) return ['cover'];
    const traded = !review.prediction.empty;
    const hasCategories = traded && !review.categories.skip && review.categories.top.length > 0;
    const hasWinRate = traded && !review.win_rate.skip && !!review.win_rate.peak_winrate_month;
    return [
        'cover',
        'posts',
        ...(review.top_liked_post.skip ? [] : (['topPost'] as const)),
        'market',
        ...(hasCategories ? (['categories'] as const) : []),
        ...(hasWinRate ? (['winRate'] as const) : []),
        // Only a year that actually lost money gets the easter egg.
        ...((review.win_rate.worst_single_trade?.profit ?? 0) < 0 ? (['loss'] as const) : []),
        'blessing',
        'pass',
    ];
}

/** Taps on these never turn the page. */
const INTERACTIVE_SELECTOR = 'button, .sheet, .modal-mask, .campaign-back-bar';

/** Cover copy for the job step the poll last returned. */
function loadingKey(step: YearReviewStep | null) {
    if (step === 'queued') return 'cover.queued';
    if (step === 'social') return 'cover.social';
    if (step === 'prediction') return 'cover.prediction';
    if (step === 'greeting') return 'cover.greeting';
    return 'cover.loading';
}

export const CampaignPage = memo(function CampaignPage() {
    const t = useTranslations();
    const loginState = useLoginState();
    const token = loginState.data;
    const yearReview = useYearReview();
    const ownUidQuery = useOwnFireflyUid(token);
    const ownUid = ownUidQuery.data ?? null;
    const accountProfile = useAccountProfile();
    const account = accountProfile.data;
    const avatarUrl = account?.avatar.url || null;
    const avatarReady = useImageReady(avatarUrl);
    const [{ loading: loggingIn }, login] = useLogin();
    // Held back until the account, its avatar and the display UID are in, and every bulb is lit, so the deck appears at once.
    const dataReady = !!yearReview.result && !accountProfile.isLoading && avatarReady && !ownUidQuery.isLoading;
    const litBulbs = useLitBulbs(yearReview.signedIn !== false && !yearReview.failed);
    const revealed = useReveal(dataReady, litBulbs.allLit);
    const review = revealed ? yearReview.result : null;
    const slides = useMemo(() => getSlides(review), [review]);
    const slideCount = slides.length;
    const [rawIndex, setIndex] = useState(0);
    const index = Math.min(rawIndex, slideCount - 1);
    const slideId = slides[index];
    const username = account?.nickname ?? null;
    const shareUrl = yearReviewShareUrl(ownUid);
    const data = useMemo(
        () => (review ? { review, profile: { username: username ?? 'Firefly', avatarUrl } } : null),
        [review, username, avatarUrl],
    );
    // Hidden first, so a glance or a screenshot does not give the amount away.
    const [lossHidden, setLossHidden] = useState(true);
    const [sheet, setSheet] = useState<'share' | 'friends' | null>(null);
    const [shareTo, setShareTo] = useState<Friend | 'post' | null>(null);
    // The text stays while the bubble fades out; `shown` alone drives the fade.
    const [toast, setToast] = useState<{ text: string; shown: boolean } | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const phoneRef = useRef<HTMLDivElement>(null);
    const pointer = useRef({ x: 0, y: 0, moved: false, ignored: false });

    const closeSheet = useCallback(() => setSheet(null), []);

    const showToast = useCallback((message: string) => {
        setToast({ text: message, shown: true });
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast((value) => (value ? { ...value, shown: false } : null)), 2200);
    }, []);

    const go = useEffectEvent((nextIndex: number) => {
        setIndex(Math.max(0, Math.min(slideCount - 1, nextIndex)));
        setSheet(null);
    });

    const next = useEffectEvent(() => {
        if (index < slideCount - 1) go(index + 1);
    });

    const prev = useEffectEvent(() => {
        if (index > 0) go(index - 1);
    });

    useEffect(() => {
        const fromHash = () => {
            const match = /^#(\d+)$/.exec(window.location.hash);
            if (match) go(Number.parseInt(match[1], 10) - 1);
        };
        fromHash();
        window.addEventListener('hashchange', fromHash);
        return () => window.removeEventListener('hashchange', fromHash);
    }, []);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (sheet) return;
            // Space activates the focused button; it only turns the page elsewhere.
            if (event.key === ' ' && event.target instanceof Element && event.target.closest('button')) return;
            if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
                event.preventDefault();
                next();
            }
            if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
                event.preventDefault();
                prev();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [sheet]);

    useEffect(() => {
        return () => {
            if (toastTimer.current) clearTimeout(toastTimer.current);
        };
    }, []);

    const handlePointerDown = (event: PointerEvent) => {
        const target = event.target as Element;
        pointer.current = {
            x: event.clientX,
            y: event.clientY,
            moved: false,
            ignored: !!target.closest(INTERACTIVE_SELECTOR),
        };
    };

    const handlePointerMove = (event: PointerEvent) => {
        if (Math.abs(event.clientX - pointer.current.x) > 10 || Math.abs(event.clientY - pointer.current.y) > 10) {
            pointer.current.moved = true;
        }
    };

    const handlePointerUp = (event: PointerEvent) => {
        const target = event.target as Element;
        if (pointer.current.ignored || target.closest(INTERACTIVE_SELECTOR)) return;

        const dx = event.clientX - pointer.current.x;
        const dy = event.clientY - pointer.current.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) next();
            else prev();
            return;
        }
        if (pointer.current.moved) return;
        const phone = phoneRef.current;
        if (!phone) return;
        const rect = phone.getBoundingClientRect();
        if (event.clientX - rect.left > rect.width / 2) next();
        else prev();
    };

    const handleSaveShare = async (card: HTMLElement) => {
        const saved = await saveShareCard(card, 'firefly-wrapped-2026.png').catch(() => false);
        if (saved) closeSheet();
        showToast(saved ? t('toast.saved') : t('toast.saveFailed'));
    };

    const handleShareToFriend = async (card: HTMLElement) => {
        if (!shareTo) return;
        const friend = shareTo === 'post' ? null : shareTo;
        const text = `${friend ? t('pass.composeText', { handle: friend.handle }) : t('pass.composeTextPlain')}\n${shareUrl}`;
        const image = await shareCardDataUrl(card).catch(() => null);
        const opened = await composeWithFriend(friend, text, image).catch(() => null);
        if (opened) {
            closeSheet();
            return;
        }
        // false: no Compose outside Firefly; null: the hand-off failed.
        showToast(opened === false ? t('toast.openInFirefly') : t('toast.composeFailed'));
    };

    const coverAction =
        yearReview.signedIn === false ? (
            <button
                className="btn btn-yellow"
                type="button"
                disabled={loggingIn}
                onClick={(event) => {
                    event.stopPropagation();
                    void login();
                }}
            >
                {t('cover.signIn')}
            </button>
        ) : yearReview.failed ? (
            <>
                <div className="tap-tip">{t('cover.failed')}</div>
                <button
                    className="btn btn-yellow"
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        yearReview.retry();
                    }}
                >
                    {t('cover.retry')}
                </button>
            </>
        ) : review ? null : (
            <div className="cover-status" role="status">
                <div className="tap-tip">{t(loadingKey(yearReview.step))}</div>
                {yearReview.estimatedSeconds !== null &&
                yearReview.estimatedSeconds !== undefined &&
                yearReview.estimatedSeconds > 0 ? (
                    <div className="cover-eta">{t('cover.remaining', { seconds: yearReview.estimatedSeconds })}</div>
                ) : null}
            </div>
        );

    // Signed in and waiting for the review: the cover shows the light-string loader and no page count yet.
    const loading = !review && yearReview.signedIn !== false && !yearReview.failed;

    const slideState = (id: SlideId) => {
        const position = slides.indexOf(id);
        return { active: position === index, prev: position !== -1 && position < index };
    };

    return (
        <WrappedDataContext value={data}>
            <div className="desk-note">{t('deskNote')}</div>

            <main
                ref={phoneRef}
                id="phone"
                className={slideId === 'posts' ? 'phone light' : 'phone'}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
            >
                <h1 className="sr-only">{t('title')}</h1>
                <div className="progress" aria-hidden>
                    {review
                        ? Array.from({ length: slideCount }, (_, i) => (
                              <i key={i} className={i < index ? 'done' : i === index ? 'cur' : undefined} />
                          ))
                        : null}
                </div>
                <div className="topbar">
                    {/* stopPropagation: phone left/right taps must not swallow the back control */}
                    <div
                        className="topbar-start"
                        onPointerDown={(event) => event.stopPropagation()}
                        onPointerMove={(event) => event.stopPropagation()}
                        onPointerUp={(event) => event.stopPropagation()}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <BackBar label={t('back')} className="wrapped-back" />
                        {/* The bar fills in once the review is ready; back stays, it is the only way out on phones. */}
                        {loading ? null : <BrandMark name={username} avatarUrl={avatarUrl} />}
                    </div>
                    {loading ? null : <div className="demo-pill">{t('editionPill')}</div>}
                </div>

                <div className="slides">
                    <SlideCover
                        {...slideState('cover')}
                        username={username}
                        action={coverAction}
                        loading={loading}
                        failed={!review && !!yearReview.failed && yearReview.signedIn !== false}
                        litBulbs={litBulbs.lit}
                    />
                    {data ? (
                        <>
                            <SlidePosts {...slideState('posts')} />
                            {slides.includes('topPost') ? <SlideTopPost {...slideState('topPost')} /> : null}
                            <SlideMarket {...slideState('market')} />
                            {slides.includes('categories') ? <SlideCategories {...slideState('categories')} /> : null}
                            {slides.includes('winRate') ? <SlideWinRate {...slideState('winRate')} /> : null}
                            {slides.includes('loss') ? (
                                <SlideLoss
                                    {...slideState('loss')}
                                    hidden={lossHidden}
                                    onToggleHide={() => setLossHidden((value) => !value)}
                                />
                            ) : null}
                            <SlideBlessing {...slideState('blessing')} />
                            <SlidePass
                                active={slideId === 'pass'}
                                prev={false}
                                sheet={sheet}
                                onOpenShare={() => {
                                    setShareTo(null);
                                    setSheet('share');
                                    void campaignEvents.captureShareClick();
                                }}
                                onCloseSheet={closeSheet}
                                onMentionShare={() => setSheet('friends')}
                                shareUrl={shareUrl}
                                shareTo={shareTo}
                                onPickFriend={(picked) => {
                                    setShareTo(picked);
                                    setSheet('share');
                                }}
                                onPostWithoutFriend={() => {
                                    setShareTo('post');
                                    setSheet('share');
                                }}
                                onSaveShare={handleSaveShare}
                                onShareToFriend={handleShareToFriend}
                                toast={toast}
                            />
                        </>
                    ) : null}
                </div>

                <nav className="pager">
                    {/* Disabled, not removed, at the ends: the page number stays centered. */}
                    <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                        {t('prevPage')}
                    </button>
                    <div />
                    <button type="button" disabled={index === slideCount - 1} onClick={() => setIndex(index + 1)}>
                        {t('nextPage')}
                    </button>
                </nav>
                <div className="sr-only" aria-live="polite">
                    {review
                        ? t('pageStatus', { page: index + 1, total: slideCount, title: t(SLIDE_TITLES[slideId]) })
                        : null}
                </div>
            </main>
        </WrappedDataContext>
    );
});
