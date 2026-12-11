'use client';

import { BackBar } from '@dimensiondev/campaign/components/BackBar';
import { useTranslations } from 'next-intl';
import { memo, useCallback, useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';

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

const SLIDE_COUNT = 8;

function pad(n: number) {
    return n < 10 ? `0${n}` : String(n);
}

export const CampaignPage = memo(function CampaignPage() {
    const t = useTranslations();
    const [index, setIndex] = useState(0);
    const [lossHidden, setLossHidden] = useState(false);
    const [sheet, setSheet] = useState<'pass' | 'share' | null>(null);
    const [selectedFriend, setSelectedFriend] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const phoneRef = useRef<HTMLDivElement>(null);
    const pointer = useRef({ x: 0, y: 0, moved: false });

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
            if (event.key === 'Escape') {
                setSheet(null);
                return;
            }
            if (sheet) return;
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
        pointer.current = { x: event.clientX, y: event.clientY, moved: false };
    };

    const handlePointerMove = (event: PointerEvent) => {
        if (Math.abs(event.clientX - pointer.current.x) > 10 || Math.abs(event.clientY - pointer.current.y) > 10) {
            pointer.current.moved = true;
        }
    };

    const handlePointerUp = (event: PointerEvent) => {
        const target = event.target as Element;
        if (target.closest('button, .friend, .sheet, .modal-mask, .campaign-back-bar')) return;

        const dx = event.clientX - pointer.current.x;
        const dy = event.clientY - pointer.current.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) next();
            else prev();
            return;
        }
        if (pointer.current.moved) return;
        if (sheet) {
            closeSheet();
            return;
        }
        const phone = phoneRef.current;
        if (!phone) return;
        const rect = phone.getBoundingClientRect();
        if (event.clientX - rect.left > rect.width / 2) next();
        else prev();
    };

    const handleSendHat = () => {
        if (!selectedFriend) {
            showToast('请先选一位朋友');
            setSheet('pass');
            return;
        }
        closeSheet();
        showToast(`🎅 已把圣诞帽送给 @${selectedFriend}（Demo 示意）`);
    };

    const handleSaveShare = () => {
        closeSheet();
        showToast('🖼️ 分享图为示意，Demo 不会实际保存');
    };

    return (
        <>
            <BackBar
                label={t('back')}
                className="fixed top-0 right-0 left-0 z-50"
                buttonClassName="rounded-full bg-[#FFE23D] text-[#120A2A] shadow-[3px_3px_0_#120A2A]"
            />
            <div className="desk-note">
                Firefly Wrapped 圣诞版 · <b>DEMO</b> · 点击右侧下一页 / 左侧上一页 · ← → 方向键
            </div>

            <div
                ref={phoneRef}
                id="phone"
                className={index === 1 ? 'phone light' : 'phone'}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
            >
                <div className="progress">
                    {Array.from({ length: SLIDE_COUNT }, (_, i) => (
                        <i key={i} className={i < index ? 'done' : i === index ? 'cur' : undefined} />
                    ))}
                </div>
                <div className="topbar">
                    <BrandMark />
                    <div className="demo-pill">{t('demoPill')}</div>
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
                        onOpenShare={() => setSheet('share')}
                        onCloseSheet={closeSheet}
                        onSendHat={handleSendHat}
                        onSaveShare={handleSaveShare}
                        toast={toast}
                    />
                </div>

                <div className="hint" style={{ visibility: index === 0 ? 'hidden' : 'visible' }}>
                    ← 上一页
                </div>
                <div className="pageno">
                    {pad(index + 1)} / {pad(SLIDE_COUNT)}
                </div>
            </div>
        </>
    );
});
