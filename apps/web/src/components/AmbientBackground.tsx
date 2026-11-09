'use client';

import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname } from 'next/navigation.js';
import { memo, useCallback, useEffect, useState } from 'react';

type SparkTone = 'pink' | 'blush' | 'purple' | 'indigo' | 'periwinkle';

interface SparkSpec {
    top: string;
    left: string;
    size: number;
    cycle: string;
    path: 'a' | 'b' | 'c' | 'd';
    tone: SparkTone;
}

const SPARK_APPEAR_START_S = 5;
const SPARK_APPEAR_STAGGER_S = 2.5;
const SPARK_ENTER_S = 2.2;
const AMBIENT_FADE_OUT_MS = 2000;

function sparkAppearDelay(index: number) {
    return SPARK_APPEAR_START_S + index * SPARK_APPEAR_STAGGER_S;
}

// Life (fade/vanish) and drift share the same delay so a hop happens only while
// the spark is at opacity 0. Breath is a separate scale loop. Entrance is
// staggered per spark so a refresh does not pop the whole field at once.
const BREATHS = ['5.2s', '6.3s', '5.6s', '7.0s', '5.8s', '6.6s'] as const;
const SPARKS: readonly SparkSpec[] = [
    { top: '8%', left: '6%', size: 7, cycle: '56s', path: 'a', tone: 'pink' },
    { top: '14%', left: '22%', size: 8, cycle: '64s', path: 'b', tone: 'indigo' },
    { top: '18%', left: '63%', size: 9, cycle: '72s', path: 'd', tone: 'purple' },
    { top: '7%', left: '81%', size: 6, cycle: '54s', path: 'a', tone: 'periwinkle' },
    { top: '32%', left: '12%', size: 7, cycle: '62s', path: 'c', tone: 'purple' },
    { top: '38%', left: '33%', size: 8, cycle: '58s', path: 'd', tone: 'blush' },
    { top: '42%', left: '74%', size: 10, cycle: '66s', path: 'b', tone: 'pink' },
    { top: '48%', left: '4%', size: 9, cycle: '55s', path: 'c', tone: 'periwinkle' },
    { top: '51%', left: '47%', size: 8, cycle: '59s', path: 'a', tone: 'pink' },
    { top: '58%', left: '68%', size: 7, cycle: '71s', path: 'b', tone: 'indigo' },
    { top: '67%', left: '16%', size: 7, cycle: '65s', path: 'd', tone: 'blush' },
    { top: '72%', left: '39%', size: 10, cycle: '61s', path: 'a', tone: 'pink' },
    { top: '78%', left: '79%', size: 11, cycle: '53s', path: 'c', tone: 'purple' },
    { top: '84%', left: '9%', size: 8, cycle: '67s', path: 'd', tone: 'indigo' },
    { top: '81%', left: '55%', size: 9, cycle: '64s', path: 'b', tone: 'blush' },
    { top: '91%', left: '72%', size: 7, cycle: '73s', path: 'c', tone: 'pink' },
];

function isBareChatPathname(pathname: string) {
    return isRoutePathname(stripLocalePathname(pathname), '/chat', true);
}

function useIsBareChatRoute() {
    const routerPath = usePathname();
    const [isBare, setIsBare] = useState(() => isBareChatPathname(routerPath));

    const sync = useCallback(() => {
        // Incognito has no atmosphere; ChatEmbed fires the event below when it toggles `?incognito`.
        const isIncognito = new URLSearchParams(window.location.search).has('incognito');
        setIsBare(isBareChatPathname(window.location.pathname) && !isIncognito);
    }, []);

    useEffect(() => {
        sync();
    }, [routerPath, sync]);

    useEffect(() => {
        window.addEventListener('popstate', sync);
        // ChatEmbed fires this after replaceState (Next pathname stays `/chat`).
        window.addEventListener('firefly-chat-url', sync);
        return () => {
            window.removeEventListener('popstate', sync);
            window.removeEventListener('firefly-chat-url', sync);
        };
    }, [sync]);

    return isBare;
}

/**
 * Atmosphere for the bare `/chat` route only (not `/chat/[sessionId]`).
 * Mounted by `ChatAccessGate` in the persistent `chat/layout.tsx` so a Next navigation to
 * `/chat/:id` can fade the layer out instead of tearing it down. ChatEmbed
 * also `replaceState`s to `/chat/:id` without a Next navigation (to keep the
 * iframe alive); that path is hidden via the address bar. `fixed` keeps the layer from being cropped at the sidebar edge and
 * `-z-1` keeps it behind the chat content inside the app's stacking context.
 * Pointer events stay off so it never intercepts clicks.
 */
export const AmbientBackground = memo(function AmbientBackground() {
    const isBareChatRoute = useIsBareChatRoute();
    const [isRendered, setIsRendered] = useState(isBareChatRoute);

    useEffect(() => {
        if (isBareChatRoute) {
            setIsRendered(true);
            return;
        }
        if (!isRendered) return;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setIsRendered(false);
            return;
        }

        const timeoutId = window.setTimeout(() => setIsRendered(false), AMBIENT_FADE_OUT_MS);
        return () => window.clearTimeout(timeoutId);
    }, [isBareChatRoute, isRendered]);

    if (!isRendered) return null;

    return (
        <div
            className={cn('ambient-background pointer-events-none fixed inset-0 -z-1 overflow-hidden', {
                'ambient-background-leave': !isBareChatRoute,
            })}
            aria-hidden
        >
            <div className="ambient-glows">
                <div className="ambient-wash" />
                <div className="chat-glow chat-glow-pink" />
                <div className="chat-glow chat-glow-purple" />
                <div className="chat-glow chat-glow-violet" />
                <div className="chat-glow chat-glow-magenta" />
            </div>
            {SPARKS.map((spark, index) => {
                const appear = sparkAppearDelay(index);
                const appearDelay = `${appear}s`;
                return (
                    <span
                        key={`${spark.top}-${spark.left}`}
                        className={cn('chat-spark-drift', {
                            'chat-spark-path-a': spark.path === 'a',
                            'chat-spark-path-b': spark.path === 'b',
                            'chat-spark-path-c': spark.path === 'c',
                            'chat-spark-path-d': spark.path === 'd',
                        })}
                        style={{
                            top: spark.top,
                            left: spark.left,
                            animationDuration: spark.cycle,
                            animationDelay: appearDelay,
                        }}
                    >
                        <span
                            className="chat-spark-breathe"
                            style={{
                                animationDuration: `${SPARK_ENTER_S}s, ${BREATHS[index % BREATHS.length]}`,
                                animationDelay: `${appear}s, ${appear + SPARK_ENTER_S}s`,
                            }}
                        >
                            <span
                                className={cn('chat-spark', {
                                    'chat-spark-pink': spark.tone === 'pink',
                                    'chat-spark-blush': spark.tone === 'blush',
                                    'chat-spark-purple': spark.tone === 'purple',
                                    'chat-spark-indigo': spark.tone === 'indigo',
                                    'chat-spark-periwinkle': spark.tone === 'periwinkle',
                                })}
                                style={{
                                    width: spark.size,
                                    height: spark.size,
                                    animationDuration: spark.cycle,
                                    animationDelay: appearDelay,
                                }}
                            />
                        </span>
                    </span>
                );
            })}
        </div>
    );
});
