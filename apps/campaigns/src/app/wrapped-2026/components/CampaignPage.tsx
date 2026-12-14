'use client';

import { BackBar } from '@dimensiondev/campaign/components/BackBar';
import { useTranslations } from 'next-intl';
import { memo, type PointerEvent, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import { campaignEvents } from '#/app/wrapped-2026/campaign.js';
import { BrandMark } from '#/app/wrapped-2026/components/BrandMark.js';
import {
    SlideBlessing,
    SlideCover,
    SlideLoss,
    SlideMarket,
    SlidePass,
    SlidePosts,
    SlideTopPost,
    SlideWinRate,
} from '#/app/wrapped-2026/components/slides.js';

/** Message key of each slide's name, read out when the slide changes. */
const SLIDE_TITLES = [
    'title',
    'posts.kicker',
    'topPost.kicker',
    'market.kicker',
    'winRate.kicker',
    'loss.kicker',
    'blessing.kicker',
    'pass.tip',
] as const;

const SLIDE_COUNT = SLIDE_TITLES.length;

/** Taps on these never turn the page. */
const INTERACTIVE_SELECTOR = 'button, .sheet, .modal-mask, .campaign-back-bar';

function pad(n: number) {
    return n < 10 ? `0${n}` : String(n);
}

export const CampaignPage = memo(function CampaignPage() {
    const t = useTranslations();
    const [index, setIndex] = useState(0);
    // Hidden first, so a glance or a screenshot does not give the amount away.
    const [lossHidden, setLossHidden] = useState(true);
    const [sheet, setSheet] = useState<'pass' | 'share' | null>(null);
    const [selectedFriend, setSelectedFriend] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const phoneRef = useRef<HTMLDivElement>(null);
    const pointer = useRef({ x: 0, y: 0, moved: false, ignored: false });

    const closeSheet = useCallback(() => setSheet(null), []);

    const showToast = useCallback((message: string) => {
        setToast(message);
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 2200);
    }, []);

    const go = useEffectEvent((nextIndex: number) => {
        setIndex(Math.max(0, Math.min(SLIDE_COUNT - 1, nextIndex)));
        setSheet(null);
    });

    const next = useEffectEvent(() => {
        if (index < SLIDE_COUNT - 1) go(index + 1);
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

    const handleSendHat = () => {
        if (!selectedFriend) {
            showToast(t('toast.pickFriend'));
            setSheet('pass');
            return;
        }
        closeSheet();
        showToast(t('toast.hatSent', { handle: selectedFriend }));
    };

    const handleSaveShare = () => {
        closeSheet();
        showToast(t('toast.shareReady'));
    };

    return (
        <>
            <div className="desk-note">{t('deskNote')}</div>

            <main
                ref={phoneRef}
                id="phone"
                className={index === 1 ? 'phone light' : 'phone'}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
            >
                <h1 className="sr-only">{t('title')}</h1>
                <div className="progress" aria-hidden>
                    {Array.from({ length: SLIDE_COUNT }, (_, i) => (
                        <i key={i} className={i < index ? 'done' : i === index ? 'cur' : undefined} />
                    ))}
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
                        <BrandMark />
                    </div>
                    <div className="demo-pill">{t('editionPill')}</div>
                </div>

                <div className="slides">
                    <SlideCover active={index === 0} prev={index > 0} />
                    <SlidePosts active={index === 1} prev={index > 1} />
                    <SlideTopPost active={index === 2} prev={index > 2} />
                    <SlideMarket active={index === 3} prev={index > 3} />
                    <SlideWinRate active={index === 4} prev={index > 4} />
                    <SlideLoss
                        active={index === 5}
                        prev={index > 5}
                        hidden={lossHidden}
                        onToggleHide={() => setLossHidden((value) => !value)}
                    />
                    <SlideBlessing active={index === 6} prev={index > 6} />
                    <SlidePass
                        active={index === 7}
                        prev={false}
                        selectedFriend={selectedFriend}
                        onSelectFriend={setSelectedFriend}
                        sheet={sheet}
                        onOpenPass={() => setSheet('pass')}
                        onOpenShare={() => {
                            setSheet('share');
                            void campaignEvents.captureShareClick();
                        }}
                        onCloseSheet={closeSheet}
                        onSendHat={handleSendHat}
                        onSaveShare={handleSaveShare}
                        toast={toast}
                    />
                </div>

                <nav className="pager">
                    {/* Disabled, not removed, at the ends: the page number stays centered. */}
                    <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                        {t('prevPage')}
                    </button>
                    <div className="pageno" aria-hidden>
                        {pad(index + 1)} / {pad(SLIDE_COUNT)}
                    </div>
                    <button type="button" disabled={index === SLIDE_COUNT - 1} onClick={() => setIndex(index + 1)}>
                        {t('nextPage')}
                    </button>
                </nav>
                <div className="sr-only" aria-live="polite">
                    {t('pageStatus', { page: index + 1, total: SLIDE_COUNT, title: t(SLIDE_TITLES[index]) })}
                </div>
            </main>
        </>
    );
});
