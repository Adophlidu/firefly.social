'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

import { DEMO_TARGET, demoSelector, tradeBuyDemo } from '#/components/PhonePreview/demo/targets.js';
import { TouchIndicator, type TouchState } from '#/components/PhonePreview/demo/TouchIndicator.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';

const HIDDEN: TouchState = { x: 0, y: 0, visible: false, tapNonce: 0, pressed: false, dragging: false };

/**
 * Which scripted demos run, keyed by the `?demo=` query value:
 *   (no param) → prediction + swap, in loop (standalone PhoneApp)
 *   ?demo=1 → browse posts (scroll → open detail → read comments)
 *   ?demo=2 → order a prediction (+ claim winnings)
 *   ?demo=3 → swap (copy a trade)
 *   ?demo=4 (or "all") → all three, in sequence
 * Hero orbit passes `demoFlow` + `onDemoComplete` so each script runs once,
 * then the parent advances to the next card (and remounts) forever.
 */
type DemoId = 'posts' | 'prediction' | 'swap';

const DEFAULT_DEMOS: DemoId[] = ['prediction', 'swap'];

function parseDemo(value: string | null): DemoId[] {
    switch (value) {
        case '1':
        case 'posts':
            return ['posts'];
        case '2':
        case 'prediction':
            return ['prediction'];
        case '3':
        case 'swap':
        case 'trade':
            return ['swap'];
        case '4':
        case 'all':
            return ['posts', 'prediction', 'swap'];
        default:
            return [];
    }
}

/** Resolve the demo list once the URL param has been read on the client. */
function resolveDemos(value: string | null | undefined): DemoId[] {
    if (value === undefined) return [];
    const fromUrl = parseDemo(value);
    return fromUrl.length > 0 ? fromUrl : DEFAULT_DEMOS;
}

/**
 * Auto-play touch demo. Drives the live UI on the hero iPhone frame (prediction
 * → swap, looping). Override with `?demo=N` for a single demo or the full sequence.
 *
 * When `demoFlow` is set (hero orbit cards), each script runs once then
 * `onDemoComplete` fires so the parent can remount onto the next card.
 * Without `demoFlow`, demos loop in-place as before.
 */
export function DemoController({
    rootRef,
    onReveal,
    autoPlay = true,
    demoFlow,
    onDemoComplete,
    setMasked = () => {},
    startMasked = false,
}: {
    rootRef: RefObject<HTMLElement | null>;
    onReveal?: (revealed: boolean) => void;
    autoPlay?: boolean;
    demoFlow?: 'prediction' | 'swap';
    /** Fired after the current `demoFlow` script finishes (hero auto-cycle). */
    onDemoComplete?: (id: 'prediction' | 'swap') => void;
    /** Toggles the "lights off" mask owned by the parent PhoneApp. */
    setMasked?: (masked: boolean) => void;
    /** True when remounted for a flow switch (already lights-off). */
    startMasked?: boolean;
}) {
    const { dispatch } = usePhoneApp();
    // Read the `?demo=` param only after mount so SSR and the first client render
    // agree (avoids a hydration mismatch from reading window during render).
    const [demoValue, setDemoValue] = useState<string | null | undefined>(undefined);
    const [touch, setTouch] = useState<TouchState>(HIDDEN);
    const nonce = useRef(0);
    // Keep the latest callback without restarting the playback effect mid-script.
    const onDemoCompleteRef = useRef(onDemoComplete);
    onDemoCompleteRef.current = onDemoComplete;

    useEffect(() => {
        setDemoValue(new URLSearchParams(window.location.search).get('demo'));
    }, []);

    useEffect(() => {
        const demos = autoPlay ? (demoFlow ? [demoFlow] : resolveDemos(demoValue)) : [];
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion || demos.length === 0) {
            // Nothing will drive the mask off later — reveal whatever's mounted
            // (static content, or the visitor's own interaction) right away.
            setMasked(false);
            return;
        }
        // Cold loads stay unmasked. Flow-switch remounts already start masked;
        // don't re-assert lights-off here or the first paint goes black again.

        let cancelled = false;
        // Loop conditions read it through a call; the effect cleanup flips it.
        const isCancelled = () => cancelled;
        // First gotoSubTab of a cold mount skips the mask; remounts / later loops use it.
        let firstScene = true;
        const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

        // Hide the indicator only after it's been idle a while; a new move within
        // the window cancels the hide so it stays visible.
        let idleTimer: ReturnType<typeof setTimeout> | undefined;
        const cancelHide = () => {
            if (idleTimer) clearTimeout(idleTimer);
            idleTimer = undefined;
        };
        const scheduleHide = (ms = 1000) => {
            cancelHide();
            idleTimer = setTimeout(() => {
                if (!cancelled) setTouch((t) => ({ ...t, visible: false }));
            }, ms);
        };

        /** Poll for a target element (it may render after a state change). */
        async function waitForEl(key: string, timeout = 1500): Promise<HTMLElement | null> {
            const sel = demoSelector(key);
            const start = Date.now();
            while (!isCancelled() && Date.now() - start < timeout) {
                const el = rootRef.current?.querySelector(sel) as HTMLElement | null;
                if (el) return el;
                await sleep(60);
            }
            return null;
        }

        /** Convert client (viewport) coords to the indicator's root-local space. */
        function toLocal(clientX: number, clientY: number) {
            const root = rootRef.current;
            if (!root) return { x: 0, y: 0 };
            const rRect = root.getBoundingClientRect();
            const scale = rRect.width / root.offsetWidth || 1;
            return { x: (clientX - rRect.left) / scale, y: (clientY - rRect.top) / scale };
        }

        /**
         * Wait until an element's position stops changing — i.e. any entrance /
         * sheet-slide / keyboard-lift animation has finished — so the next tap
         * always lands on the settled control instead of a mid-flight one.
         */
        async function settle(el: HTMLElement, timeout = 1500) {
            let prev: DOMRect | null = null;
            let stable = 0;
            const start = Date.now();
            while (!isCancelled() && Date.now() - start < timeout) {
                const r = el.getBoundingClientRect();
                if (prev && Math.abs(r.top - prev.top) < 0.5 && Math.abs(r.left - prev.left) < 0.5) {
                    stable += 1;
                    if (stable >= 2) return; // two consecutive stable frames → done
                } else {
                    stable = 0;
                }
                prev = r;
                await sleep(50);
            }
        }

        /**
         * Point the indicator at `el` (glides there) without changing its
         * visibility; returns whether the target sits in the lower half.
         */
        function pointAt(el: HTMLElement): boolean {
            const root = rootRef.current;
            if (!root) return false;
            const rRect = root.getBoundingClientRect();
            const eRect = el.getBoundingClientRect();
            // The phone is transform-scaled by an ancestor; normalize back to the
            // root's local px so the indicator lands on the control at any scale.
            const scale = rRect.width / root.offsetWidth || 1;
            const yLocal = (eRect.top + eRect.height / 2 - rRect.top) / scale;
            setTouch((t) => ({
                ...t,
                x: (eRect.left + eRect.width / 2 - rRect.left) / scale,
                y: yLocal,
                dragging: false, // glide to the target
            }));
            return yLocal > root.offsetHeight * 0.52;
        }

        /** Snap the indicator to just below the center-bottom edge, hidden, so the
         *  first tap glides it up and fades it in as it nears the target. */
        function enterFromBottom() {
            const root = rootRef.current;
            if (!root) return;
            setTouch((t) => ({
                ...t,
                x: root.offsetWidth / 2,
                y: root.offsetHeight + 8,
                visible: false, // stay hidden until it nears the first target
                pressed: false,
                dragging: true, // snap (no glide) into the start position
            }));
        }

        async function tap(key: string, quick = false, skipReveal = false) {
            const el = await waitForEl(key);
            if (cancelled || !el) return;
            // quick (digit) taps hit static keys — skip the settle wait
            if (!quick) {
                await settle(el); // wait for any in-flight animation to finish first
                if (cancelled) return;
            }
            // snappy cadence — quick (digit) taps are near-instant
            const glide = quick ? 150 : 360;
            const hold = quick ? 55 : 130;
            const after = quick ? 45 : 110;
            const trail = quick ? 30 : 80;
            cancelHide(); // it's moving again — keep it visible
            const lower = pointAt(el);
            // fade in as soon as it starts moving toward the target
            setTouch((t) => ({ ...t, visible: true }));
            await sleep(glide); // glide to target
            if (cancelled) return;
            // press down: shrink the dot + emit the ripple, then hold a beat
            nonce.current += 1;
            setTouch((t) => ({ ...t, tapNonce: nonce.current, pressed: true }));
            await sleep(hold); // hold the press
            if (cancelled) return;
            el.click();
            // zoom out (reveal the frame) AFTER the tap when interacting low down
            if (!skipReveal) onReveal?.(lower);
            await sleep(after); // keep holding briefly after the click
            if (cancelled) return;
            setTouch((t) => ({ ...t, pressed: false })); // release
            await sleep(trail);
            if (cancelled) return;
            scheduleHide(); // fade out only if it stays idle for ~2s
        }

        /**
         * Human-like swipe-up that scrolls a container down by `scrollDelta` px.
         * The finger presses low in the container and drags up while scrollTop is
         * eased forward in lockstep, so the dot tracks the content.
         */
        async function swipe(scrollKey: string, scrollDelta: number) {
            const el = await waitForEl(scrollKey);
            if (cancelled || !el) return;
            const cRect = el.getBoundingClientRect();
            const cx = cRect.left + cRect.width * 0.5;
            // swipe up to scroll down (positive delta); swipe down to scroll up
            const travel = Math.min(0.25, Math.abs(scrollDelta) / el.clientHeight);
            const fromFrac = scrollDelta >= 0 ? 0.6 : 0.4;
            const toFrac = fromFrac + (scrollDelta >= 0 ? -travel : travel);
            const start = toLocal(cx, cRect.top + cRect.height * fromFrac);
            const end = toLocal(cx, cRect.top + cRect.height * toFrac);

            cancelHide(); // it's moving again — keep it visible
            onReveal?.(false); // scrolling happens mid-screen, no zoom-out
            // bring the finger down to the start point, then press
            setTouch((t) => ({ ...t, x: start.x, y: start.y, visible: true, dragging: false }));
            await sleep(420);
            if (cancelled) return;
            setTouch((t) => ({ ...t, pressed: true, dragging: true }));
            await sleep(110);

            const startScroll = el.scrollTop;
            const steps = 18;
            const dur = 560;
            for (let i = 1; i <= steps; i += 1) {
                if (cancelled) return;
                const t = i / steps;
                const ease = 1 - Math.pow(1 - t, 2); // ease-out
                el.scrollTop = startScroll + scrollDelta * ease;
                setTouch((p) => ({ ...p, x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }));
                await sleep(dur / steps);
            }
            setTouch((t) => ({ ...t, pressed: false, dragging: false }));
            scheduleHide(); // fade out only if it stays idle for ~2s
            await sleep(240);
        }

        /** Scroll only enough to expose the next action, without touring the whole page. */
        async function revealTarget(scrollKey: string, targetKey: string) {
            const container = await waitForEl(scrollKey);
            const target = await waitForEl(targetKey);
            if (cancelled || !container || !target) return;
            await settle(target);
            const bounds = container.getBoundingClientRect();
            const rect = target.getBoundingClientRect();
            const scale = bounds.height / container.clientHeight || 1;
            const delta = Math.max(0, (rect.bottom - bounds.bottom) / scale + 20);
            if (delta > 0) await swipe(scrollKey, delta);
        }

        /**
         * Ensure we're on the home feed, then tap a sub-tab to navigate. Resetting
         * mid-scene would otherwise snap straight to the initial screen, so fade
         * out first (like a light switching off), reset while hidden, then fade
         * back in — except on a cold page load, where we keep the phone visible.
         */
        async function gotoSubTab(tab: 'Posts' | 'Predictions' | 'Swap') {
            const isFirst = firstScene;
            firstScene = false;
            // Mask only when covering a visible cut: flow-switch remounts are
            // already lights-off; in-loop resets need a fade; cold first paint stays open.
            if (!isFirst) {
                setMasked(true); // lights off — fade in before the reset is visible
                await sleep(520); // wait for mask fade-in (~480ms) + a short hold
                if (cancelled) return;
            }
            dispatch({ type: 'RESET' });
            dispatch({ type: 'SET_BOTTOM_TAB', tab: 'home' });
            await sleep(isFirst && !startMasked ? 200 : 500); // overlays only need a long wait mid-loop
            if (cancelled) return;
            dispatch({ type: 'SET_SUB_TAB', tab });
            const feed = rootRef.current?.querySelector(demoSelector(DEMO_TARGET.feedScroll));
            if (feed) feed.scrollTop = 0; // click the tab item
            if (isFirst ? startMasked : true) {
                setMasked(false); // lights on — fade out over the prepared state
                await sleep(650); // feed animates in
            } else {
                await sleep(350); // brief settle without a mask cycle
            }
        }

        async function runSwap() {
            await gotoSubTab('Posts');
            await revealTarget(DEMO_TARGET.feedScroll, tradeBuyDemo(0));
            await sleep(400);
            await tap(tradeBuyDemo(0)); // pick a trade from the list → swap sheet
            await sleep(500);
            // type "1.0" on the built-in keypad
            await tap(DEMO_TARGET.key1, true);
            await tap(DEMO_TARGET.key0, true);
            await sleep(500);
            await tap(DEMO_TARGET.swapReview); // Review → swap result (confetti)
            await sleep(1800);
            await tap('share-result');
            await sleep(900);
            await tap('publish-post'); // Post (loading) → detail with live likes
            await sleep(5300);
        }

        async function runPrediction() {
            await gotoSubTab('Posts');
            await swipe(DEMO_TARGET.feedScroll, 40);
            await tap(DEMO_TARGET.predCard); // open the market detail page
            await sleep(900);
            await revealTarget(DEMO_TARGET.predDetailScroll, DEMO_TARGET.predMarketBuy);
            await sleep(500);
            await tap(DEMO_TARGET.predMarketBuy); // Buy Yes on the top market → order sheet
            await sleep(500);
            // type "20" on the built-in keypad
            await tap(DEMO_TARGET.key2, true);
            await tap(DEMO_TARGET.key0, true);
            await sleep(500);
            await tap(DEMO_TARGET.orderPlace); // Buy (loading) → order result → feed
            // result plays (~3.7s), then the reward banner animates in (~2.4s later);
            // pause a beat after it settles so it reads before we tap it
            await sleep(7700);
            const feed = rootRef.current?.querySelector(demoSelector(DEMO_TARGET.feedScroll));
            if (feed) feed.scrollTop = 0;
            await tap(DEMO_TARGET.rewardBanner); // claim entrance → confirm modal (banner exits)
            await sleep(800);
            await tap(DEMO_TARGET.claimProceeds, false, true); // process → success toast (no zoom-out)
            await sleep(1800);
            await tap('share-result');
            await sleep(900);
            await tap('publish-post'); // Post (loading) → detail with live likes
            await sleep(5300);
        }

        async function runPosts() {
            await gotoSubTab('Posts');
            // start from the top of the feed, then browse the timeline
            const feed = await waitForEl(DEMO_TARGET.feedScroll);
            if (feed) feed.scrollTop = 0;
            await swipe(DEMO_TARGET.feedScroll, 120);
            await sleep(1400);
        }

        const run = { posts: runPosts, prediction: runPrediction, swap: runSwap };

        (async () => {
            while (!isCancelled()) {
                for (const id of demos) {
                    if (cancelled) break;
                    cancelHide();
                    setTouch((t) => ({ ...t, visible: false }));
                    onReveal?.(false);
                    await sleep(350);
                    enterFromBottom(); // slide the indicator in from the center bottom
                    await sleep(220);
                    await run[id]();
                }
                if (cancelled) break;
                // Hero orbit: one script per mount — fade to lights-off, then hand
                // off so the parent can advance the active card (and remount).
                if (demoFlow && onDemoCompleteRef.current) {
                    setMasked(true);
                    await sleep(520);
                    if (cancelled) return;
                    onDemoCompleteRef.current(demoFlow);
                    return;
                }
                cancelHide();
                setTouch((t) => ({ ...t, visible: false }));
                onReveal?.(false);
                await sleep(1000);
            }
        })();

        return () => {
            cancelled = true;
            cancelHide();
            onReveal?.(false);
            // don't leave the phone masked if playback stops mid-transition
            setMasked(false);
        };
    }, [autoPlay, demoValue, dispatch, rootRef, onReveal, demoFlow, setMasked, startMasked]);

    const activeDemos = demoValue === undefined ? [] : autoPlay ? resolveDemos(demoValue) : parseDemo(demoValue);
    if (!autoPlay || activeDemos.length === 0) return null;
    return <TouchIndicator touch={touch} />;
}
