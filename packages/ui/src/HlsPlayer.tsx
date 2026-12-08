'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { MaximizeIcon } from '@dimensiondev/icons/MaximizeIcon';
import { MinimizeIcon } from '@dimensiondev/icons/MinimizeIcon';
import { PauseIcon } from '@dimensiondev/icons/PauseIcon';
import { PlayIcon } from '@dimensiondev/icons/PlayIcon';
import { VolumeIcon } from '@dimensiondev/icons/VolumeIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import Hls, { FetchLoader, type LoaderContext } from 'hls.js';
import { type ChangeEvent, type CSSProperties, memo, useCallback, useEffect, useRef, useState } from 'react';

import { touchTargetClassName } from '#/touchTargetClassName.js';

/** Stream relay fallback when rate-limited: finite `endN.ts` playlist that 404s. */
const STALE_END_PLAYLIST_SEGMENT = /end\d+\.ts/i;

// X's video CDN returns 403 when a cross-origin Referer is sent, while the document
// keeps strict-origin-when-cross-origin for Google One Tap and embeds. Neither <video>
// nor XMLHttpRequest supports referrerPolicy, so HlsPlayer loads these hosts via fetch.
const NO_REFERRER_MEDIA_HOSTS = new Set(['video.twimg.com']);

export function isNoReferrerMediaUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return (
            (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
            NO_REFERRER_MEDIA_HOSTS.has(parsed.hostname.toLowerCase())
        );
    } catch {
        return false;
    }
}

export function createNoReferrerHlsRequest(context: LoaderContext, initParams: RequestInit): Request {
    return new Request(context.url, { ...initParams, referrerPolicy: 'no-referrer' });
}

export async function fetchMediaBlobUrl(url: string, signal: AbortSignal): Promise<string> {
    const response = await fetch(url, { referrerPolicy: 'no-referrer', signal });
    if (!response.ok) {
        throw new Error(`Media request failed with status ${response.status}`);
    }
    const blob = await response.blob();
    if (signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
    }
    return URL.createObjectURL(blob);
}

function isStaleStreamEndSegmentUrl(url: string): boolean {
    return STALE_END_PLAYLIST_SEGMENT.test(url);
}

/** Minimal same-tab "pause every other player" coordination, scoped to this component only. */
function dispatchHlsPlayerPlay(video: HTMLVideoElement) {
    document.dispatchEvent(new CustomEvent<HTMLVideoElement>('hls-player-play', { detail: video }));
}

function listenHlsPlayerPlay(handler: (video: HTMLVideoElement) => void) {
    const listener = (event: Event) => handler((event as CustomEvent<HTMLVideoElement>).detail);
    document.addEventListener('hls-player-play', listener);
    return () => document.removeEventListener('hls-player-play', listener);
}

export type HlsPlayerErrorKind = 'unavailable' | 'media-error' | 'unrecoverable' | 'unsupported-format';

export interface HlsPlayerProps {
    src: string;
    autoPlay?: boolean;
    enableViewportAutoPlay?: boolean;
    /** Called when the stream fails terminally (after automatic retries are exhausted). */
    onFatalError?: () => void;
    /** Reload the master playlist when the stream relay serves a stale `endN.ts` VOD fallback. */
    reloadOnStaleEnd?: boolean;
    className?: string;
    mode?: 'video' | 'gif' | 'live';
    poster?: string;
}

function ErrorMessage({ kind }: { kind: HlsPlayerErrorKind }) {
    switch (kind) {
        case 'unavailable':
            return <Trans>Stream unavailable.</Trans>;
        case 'media-error':
            return <Trans>Media error. Attempting recovery...</Trans>;
        case 'unrecoverable':
            return <Trans>Unrecoverable player error.</Trans>;
        case 'unsupported-format':
            return <Trans>Failed to load video source. Format may be unsupported.</Trans>;
    }
}

// VOD: cap network-error retries so a dead source can't loop forever.
const MAX_NETWORK_RETRIES = 3;
// Live: the stream relay rotates CDNs and briefly serves stale/IP-blocked nodes,
// so keep retrying with backoff and only give up after a sustained outage —
// dropping a live source on a transient burst is what made it vanish.
const LIVE_RECOVERY_WINDOW_MS = 120_000;
const LIVE_RETRY_BASE_MS = 2000;
const LIVE_RETRY_MAX_MS = 15_000;
const MAX_STALE_END_RELOADS = 5;

// Emitted as a static asset by the bundler; hls.js shares one worker across players.
const HLS_WORKER_URL = new URL('hls.js/dist/hls.worker.js', import.meta.url).href;

const CONTROL_BUTTON_CLASS_NAME = cn(
    'focus-visible:ring-highlight hover:text-highlight rounded p-1 text-white transition-colors focus-visible:outline-none focus-visible:ring-2',
    touchTargetClassName('compact'),
);

/** A slim track with a small brand-coloured thumb; the played part is painted by getRangeFillStyle. */
const RANGE_CLASS_NAME = cn(
    // Only the size animates: Chrome cross-fades a changing background, which made the fill trail the thumb.
    'cursor-pointer appearance-none rounded-full transition-[height,width]',
    '[&::-webkit-slider-thumb]:bg-highlight [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full',
    '[&::-moz-range-thumb]:bg-highlight [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0',
);

/** Paints the track up to the centre of the 12px thumb, which travels 12px less than the track's width. */
function getRangeFillStyle(percent: number): CSSProperties {
    const stop = `calc(6px + (100% - 12px) * ${Math.max(0, Math.min(100, percent)) / 100})`;
    return {
        background: `linear-gradient(to right, rgb(var(--color-highlight)) ${stop}, rgb(255 255 255 / 0.2) ${stop})`,
    };
}

function formatTime(seconds: number) {
    if (isNaN(seconds)) return '00:00';

    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    return [h, m, s]
        .filter((v, i) => v > 0 || i > 0)
        .map((v) => v.toString().padStart(2, '0'))
        .join(':');
}

export const HlsPlayer = memo<HlsPlayerProps>(function HlsPlayer({
    src,
    autoPlay = true,
    enableViewportAutoPlay = true,
    onFatalError,
    reloadOnStaleEnd = false,
    className = '',
    mode = 'video',
    poster,
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const hlsRef = useRef<Hls | null>(null);
    const mediaCleanupRef = useRef<(() => void) | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const networkRetriesRef = useRef(0);
    const liveErrorSinceRef = useRef<number | null>(null);
    const retryTimerRef = useRef<number | null>(null);
    const staleEndReloadsRef = useRef(0);
    const wasLiveRef = useRef(false);
    // Where to resume after the player was torn down off-screen.
    const resumeAtRef = useRef(0);
    // Non-live players load the level playlist and segments only while playing (`resumeLoading`).
    const startPositionRef = useRef(-1);
    const loadStartedRef = useRef(false);
    const reloadOnStaleEndRef = useRef(reloadOnStaleEnd);
    reloadOnStaleEndRef.current = reloadOnStaleEnd;
    const onFatalErrorRef = useRef(onFatalError);
    onFatalErrorRef.current = onFatalError;

    const { t } = useLingui();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [volume, setVolume] = useState(1);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState<HlsPlayerErrorKind | null>(null);
    const [loading, setLoading] = useState(true);
    const [isBuffering, setIsBuffering] = useState(false);
    const [showControls, setShowControls] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const hasInteractedRef = useRef(false);
    hasInteractedRef.current = hasInteracted;
    const inViewRef = useRef(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    // Non-live players exist only near the viewport: no manifest fetch or hls timers for off-screen rows.
    const [nearView, setNearView] = useState(mode === 'live');
    const controlsTimeoutRef = useRef<number | null>(null);

    const attemptViewportAutoPlay = useCallback(() => {
        const video = videoRef.current;
        if (!video || hasInteractedRef.current || !inViewRef.current || document.hidden) return;
        video.muted = true;
        video.play()?.catch(() => {
            video.muted = true;
            video.play()?.catch(() => {});
        });
    }, []);

    const initPlayer = useCallback(() => {
        const video = videoRef.current;
        if (!video || !nearView) return;

        mediaCleanupRef.current?.();
        mediaCleanupRef.current = null;
        if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
        }

        setLoading(true);
        setError(null);
        setProgress(0);
        setDuration(0);
        networkRetriesRef.current = 0;
        liveErrorSinceRef.current = null;
        if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
        staleEndReloadsRef.current = 0;
        wasLiveRef.current = false;
        const startPosition = mode === 'live' ? -1 : resumeAtRef.current || -1;
        startPositionRef.current = startPosition;
        loadStartedRef.current = false;

        const isM3U8 = src.toLowerCase().includes('.m3u8');
        const needsNoReferrer = isNoReferrerMediaUrl(src);

        if (isM3U8 && Hls.isSupported()) {
            const hls = new Hls({
                enableWorker: true,
                // The ESM build has no inlined worker, so without a path hls.js demuxes on the main thread.
                workerPath: HLS_WORKER_URL,
                ...(needsNoReferrer && typeof fetch === 'function' && typeof ReadableStream === 'function'
                    ? {
                          loader: FetchLoader,
                          fetchSetup: createNoReferrerHlsRequest,
                      }
                    : {}),
                // Low-latency mode chases the live edge aggressively, which hammers a
                // flaky CDN; disable it so we keep a small cushion and tolerate gaps.
                lowLatencyMode: false,
                startPosition,
                // A feed video fetches only its master playlist until it plays.
                autoStartLoad: mode === 'live',
                ...(mode === 'live'
                    ? { backBufferLength: 90 }
                    : { backBufferLength: 10, maxBufferLength: 10, maxMaxBufferLength: 30 }),
                // The upstream CDN intermittently 403s tokens. Back off exponentially on
                // segment errors instead of hammering the same dead URL — the live
                // playlist refresh will hand out fresh tokens to recover with.
                fragLoadPolicy: {
                    default: {
                        maxTimeToFirstByteMs: 10_000,
                        maxLoadTimeMs: 30_000,
                        timeoutRetry: { maxNumRetry: 2, retryDelayMs: 0, maxRetryDelayMs: 0 },
                        errorRetry: {
                            maxNumRetry: 2,
                            retryDelayMs: 1500,
                            maxRetryDelayMs: 8000,
                            backoff: 'exponential',
                        },
                    },
                },
                playlistLoadPolicy: {
                    default: {
                        maxTimeToFirstByteMs: 10_000,
                        maxLoadTimeMs: 20_000,
                        timeoutRetry: { maxNumRetry: 2, retryDelayMs: 0, maxRetryDelayMs: 0 },
                        errorRetry: {
                            maxNumRetry: 3,
                            retryDelayMs: 1000,
                            maxRetryDelayMs: 8000,
                            backoff: 'exponential',
                        },
                    },
                },
            });
            hlsRef.current = hls;
            const destroyHls = () => hls.destroy();

            hls.loadSource(src);
            hls.attachMedia(video);

            hls.on(Hls.Events.MANIFEST_PARSED, (_event: any, data: any) => {
                setLoading(false);
                networkRetriesRef.current = 0;
                wasLiveRef.current = data.levels.some((level: any) => level.details?.live);

                if (autoPlay && !enableViewportAutoPlay) {
                    video.muted = true;
                    video.play()?.catch(() => setIsPlaying(false));
                } else if (enableViewportAutoPlay) {
                    attemptViewportAutoPlay();
                }
            });

            hls.on(Hls.Events.FRAG_BUFFERED, () => {
                // Progress made; clear the retry budget so isolated glitches don't add up to fatal.
                networkRetriesRef.current = 0;
                liveErrorSinceRef.current = null;
            });

            hls.on(Hls.Events.LEVEL_SWITCHING, () => {
                setIsBuffering(true);
            });

            hls.on(Hls.Events.LEVEL_LOADED, (_event: any, data: any) => {
                const { details } = data;
                if (details.live) {
                    wasLiveRef.current = true;
                    // Successful refresh; clear the retry budget and recovery clock.
                    networkRetriesRef.current = 0;
                    liveErrorSinceRef.current = null;
                    return;
                }

                if (!reloadOnStaleEndRef.current || !wasLiveRef.current) return;

                const hasStaleEndSegments = details.fragments?.some((fragment: { url?: string }) =>
                    fragment.url ? isStaleStreamEndSegmentUrl(fragment.url) : false,
                );
                if (!hasStaleEndSegments || staleEndReloadsRef.current >= MAX_STALE_END_RELOADS) return;

                staleEndReloadsRef.current += 1;
                networkRetriesRef.current = 0;
                hls.loadSource(src);
            });

            hls.on(Hls.Events.ERROR, (_event: any, data: any) => {
                if (data.fatal) {
                    switch (data.type) {
                        case Hls.ErrorTypes.NETWORK_ERROR: {
                            const isLiveStream = mode === 'live' || wasLiveRef.current;

                            if (isLiveStream) {
                                // The relay rotates CDNs and recovers within seconds; keep
                                // retrying with backoff so a transient burst (stale playlist
                                // or an IP-blocked CDN node) never drops the source. Give up
                                // only after a sustained outage with no progress.
                                if (liveErrorSinceRef.current === null) liveErrorSinceRef.current = Date.now();
                                if (Date.now() - liveErrorSinceRef.current < LIVE_RECOVERY_WINDOW_MS) {
                                    networkRetriesRef.current += 1;
                                    setIsBuffering(true);
                                    // Exponential backoff so we don't hammer the CDN while it's 403ing.
                                    const delay = Math.min(
                                        LIVE_RETRY_BASE_MS * 2 ** (networkRetriesRef.current - 1),
                                        LIVE_RETRY_MAX_MS,
                                    );
                                    if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
                                    retryTimerRef.current = window.setTimeout(() => hls.startLoad(), delay);
                                    break;
                                }
                                setError('unavailable');
                                destroyHls();
                                onFatalErrorRef.current?.();
                                break;
                            }

                            if (networkRetriesRef.current < MAX_NETWORK_RETRIES) {
                                networkRetriesRef.current += 1;
                                // Recover behind a spinner so a transient blip doesn't look like a stop.
                                setIsBuffering(true);
                                hls.startLoad();
                            } else {
                                // Source is unreachable; stop retrying so we don't flood requests.
                                setError('unavailable');
                                destroyHls();
                                onFatalErrorRef.current?.();
                            }
                            break;
                        }
                        case Hls.ErrorTypes.MEDIA_ERROR:
                            setError('media-error');
                            hls.recoverMediaError();
                            break;
                        default:
                            setError('unrecoverable');
                            destroyHls();
                            onFatalErrorRef.current?.();
                            break;
                    }
                }
            });

            return;
        } else {
            // Standard video (webm, mp4) or Native HLS support
            const onLoadedMetadata = () => {
                setLoading(false);
                if (resumeAtRef.current) video.currentTime = resumeAtRef.current;
                if (autoPlay && !enableViewportAutoPlay) {
                    video.muted = true;
                    video.play()?.catch(() => setIsPlaying(false));
                } else if (enableViewportAutoPlay) {
                    attemptViewportAutoPlay();
                }
            };

            const onVideoError = () => {
                setError('unsupported-format');
                setLoading(false);
            };

            video.addEventListener('loadedmetadata', onLoadedMetadata);
            video.addEventListener('error', onVideoError);

            let controller: AbortController | null = null;
            let objectUrl: string | null = null;

            if (needsNoReferrer && !isM3U8) {
                controller = new AbortController();
                const currentController = controller;
                void fetchMediaBlobUrl(src, currentController.signal)
                    .then((blobUrl) => {
                        if (currentController.signal.aborted) {
                            URL.revokeObjectURL(blobUrl);
                            return;
                        }
                        objectUrl = blobUrl;
                        video.src = blobUrl;
                    })
                    .catch(() => {
                        if (currentController.signal.aborted) return;
                        setError('unsupported-format');
                        setLoading(false);
                    });
            } else {
                video.src = src;
            }

            const cleanup = () => {
                controller?.abort();
                video.removeEventListener('loadedmetadata', onLoadedMetadata);
                video.removeEventListener('error', onVideoError);
                video.removeAttribute('src');
                video.load();
                if (objectUrl) {
                    URL.revokeObjectURL(objectUrl);
                    objectUrl = null;
                }
            };
            mediaCleanupRef.current = cleanup;
            return cleanup;
        }
    }, [src, autoPlay, enableViewportAutoPlay, mode, nearView, attemptViewportAutoPlay]);

    useEffect(() => {
        resumeAtRef.current = 0;
        hasInteractedRef.current = false;
        setHasInteracted(false);
    }, [src]);

    const resumeLoading = useCallback(
        (position?: number) => {
            const hls = hlsRef.current;
            if (!hls || mode === 'live' || hls.loadingEnabled) return;
            const startPosition = loadStartedRef.current ? -1 : startPositionRef.current;
            loadStartedRef.current = true;
            hls.startLoad(position ?? startPosition);
        },
        [mode],
    );

    // A paused video keeps its buffer; stop fetching more and the hls.js stream timers.
    const pauseLoading = useCallback(() => {
        const hls = hlsRef.current;
        if (!hls || mode === 'live' || !hls.loadingEnabled) return;
        hls.stopLoad();
    }, [mode]);

    useEffect(() => {
        initPlayer();
        return () => {
            mediaCleanupRef.current?.();
            mediaCleanupRef.current = null;
            if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
            if (hlsRef.current) {
                hlsRef.current.destroy();
                hlsRef.current = null;
            }
        };
    }, [initPlayer]);

    useEffect(() => {
        if (!enableViewportAutoPlay || !containerRef.current) {
            inViewRef.current = false;
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                inViewRef.current = entry.isIntersecting;
                if (entry.isIntersecting) attemptViewportAutoPlay();
                else videoRef.current?.pause();
            },
            { threshold: 1 },
        );

        // Muted autoplay is decoration: pause it while the tab is hidden so hls.js stops loading.
        const onVisibilityChange = () => {
            if (!document.hidden) attemptViewportAutoPlay();
            else if (!hasInteractedRef.current) videoRef.current?.pause();
        };

        observer.observe(containerRef.current);
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            inViewRef.current = false;
            observer.disconnect();
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [enableViewportAutoPlay, attemptViewportAutoPlay]);

    // A feed of videos would otherwise load every one of them; create players only near the viewport.
    useEffect(() => {
        const container = containerRef.current;
        if (!container || mode === 'live') return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) {
                    const video = videoRef.current;
                    if (video?.currentTime) resumeAtRef.current = video.currentTime;
                }
                setNearView(entry.isIntersecting);
            },
            { rootMargin: '200px 0px' },
        );

        observer.observe(container);
        return () => observer.disconnect();
    }, [mode]);

    useEffect(() => {
        if (mode === 'gif') return;

        return listenHlsPlayerPlay((video) => {
            if (videoRef.current && video !== videoRef.current) {
                videoRef.current.pause();
            }
        });
    }, [mode]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(document.fullscreenElement === containerRef.current);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const togglePlay = () => {
        setHasInteracted(true);
        if (videoRef.current?.paused) {
            videoRef.current.play();
        } else {
            videoRef.current?.pause();
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current && videoRef.current.duration > 0) {
            setProgress((videoRef.current.currentTime / videoRef.current.duration) * 100);
            // If time is moving, we are definitely not buffering
            if (isBuffering) setIsBuffering(false);
        }
    };

    const handleEnded = () => {
        if (mode === 'video') {
            setIsPlaying(false);
            setProgress(100);
        }
    };

    const handleLoadedMetadata = () => {
        if (videoRef.current) setDuration(videoRef.current.duration);
    };

    const handleSeek = (e: ChangeEvent<HTMLInputElement>) => {
        setHasInteracted(true);
        const time = (parseFloat(e.target.value) / 100) * (videoRef.current?.duration || 0);
        if (videoRef.current) videoRef.current.currentTime = time;
    };

    const handleVolumeChange = (e: ChangeEvent<HTMLInputElement>) => {
        setHasInteracted(true);
        const val = Number.parseFloat(e.target.value);
        if (videoRef.current) {
            videoRef.current.volume = val;
            videoRef.current.muted = val === 0;
        }
    };

    const toggleMute = () => {
        setHasInteracted(true);
        if (videoRef.current) {
            const newMuted = !videoRef.current.muted;
            videoRef.current.muted = newMuted;
            if (!newMuted && videoRef.current.volume === 0) {
                videoRef.current.volume = 0.5;
            }
        }
    };

    const handleVolumeUpdate = () => {
        if (videoRef.current) {
            setIsMuted(videoRef.current.muted);
            const currentVolume = videoRef.current.volume;
            setVolume(isNaN(currentVolume) ? 1 : currentVolume);
        }
    };

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
            return;
        }
        // iPhone Safari has no element fullscreen API — use the native video fullscreen instead.
        if (!containerRef.current?.requestFullscreen) {
            videoRef.current?.webkitEnterFullscreen?.();
            return;
        }
        containerRef.current.requestFullscreen();
    };

    const handleMouseMove = () => {
        setShowControls(true);
        if (controlsTimeoutRef.current) window.clearTimeout(controlsTimeoutRef.current);
        controlsTimeoutRef.current = window.setTimeout(() => {
            if (isPlaying) setShowControls(false);
        }, 3000);
    };

    const handleMouseLeave = () => {
        if (!isPlaying) return;

        if (controlsTimeoutRef.current) window.clearTimeout(controlsTimeoutRef.current);
        setShowControls(false);
    };

    const currentTime = progress >= 99.9 ? duration : videoRef.current?.currentTime || 0;

    return (
        <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onClick={(e) => {
                e.stopPropagation();
                togglePlay();
            }}
            className={`group relative flex aspect-video cursor-pointer select-none items-center justify-center overflow-hidden rounded-2xl bg-black shadow-2xl ${className}`}
        >
            {(loading || isBuffering) && !error ? (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-black/40 backdrop-blur-sm">
                    <LoadingIcon size="xl" className="text-blue-500" />
                </div>
            ) : null}

            {error ? (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/90 p-8 text-center backdrop-blur-xl">
                    <div className="max-w-xs">
                        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-red-500/20">
                            <AlertCircleIcon className="size-8 text-red-500" />
                        </div>
                        <p className="mb-2 text-lg font-semibold text-white">
                            <Trans>Streaming Error</Trans>
                        </p>
                        <p className="mb-6 text-sm text-slate-400">
                            <ErrorMessage kind={error} />
                        </p>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                hasInteractedRef.current = false;
                                setHasInteracted(false);
                                initPlayer();
                            }}
                            className="w-full rounded-xl bg-blue-600 px-4 py-2 font-medium text-white shadow-lg shadow-blue-500/20 transition-all hover:bg-blue-700"
                        >
                            <Trans>Retry Stream</Trans>
                        </button>
                    </div>
                </div>
            ) : null}

            <video
                ref={videoRef}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => {
                    resumeLoading();
                    setIsPlaying(true);
                    if (mode !== 'gif' && videoRef.current) {
                        dispatchHlsPlayerPlay(videoRef.current);
                    }
                }}
                onPause={() => {
                    pauseLoading();
                    setIsPlaying(false);
                    setShowControls(true);
                }}
                onVolumeChange={handleVolumeUpdate}
                onEnded={handleEnded}
                onWaiting={() => setIsBuffering(true)}
                onStalled={() => setIsBuffering(true)}
                onSeeking={() => {
                    // Seeking a paused video still needs the target segment.
                    resumeLoading(videoRef.current?.currentTime);
                    setIsBuffering(true);
                }}
                onSeeked={() => {
                    if (videoRef.current?.paused) pauseLoading();
                    setIsBuffering(false);
                }}
                onCanPlay={() => setIsBuffering(false)}
                onPlaying={() => setIsBuffering(false)}
                className="size-full"
                playsInline
                preload="metadata"
                loop={mode === 'gif'}
                muted={mode === 'gif'}
                poster={poster}
            />

            <div
                className={cn(
                    // `dark`: the bar always sits on video, so it takes the dark theme's brand colour.
                    // Below md the player is under 200px tall: a shorter scrim and tighter rows keep the picture visible.
                    'z-1 dark absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-1 pb-1 pt-8 transition-opacity duration-500 md:from-black/90 md:via-black/40 md:pt-20',
                    showControls || mode === 'gif' ? 'opacity-100' : 'opacity-0',
                )}
            >
                {mode !== 'gif' ? (
                    <>
                        {mode !== 'live' ? (
                            <div className="group/progress relative mb-1 flex px-2 md:mb-4">
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={isNaN(progress) ? 0 : progress}
                                    onChange={handleSeek}
                                    onClick={(e) => e.stopPropagation()}
                                    aria-label={t`Video progress`}
                                    aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
                                    className={cn(RANGE_CLASS_NAME, 'h-1 w-full md:h-1.5 md:hover:h-2')}
                                    style={getRangeFillStyle(isNaN(progress) ? 0 : progress)}
                                />
                            </div>
                        ) : null}

                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        togglePlay();
                                    }}
                                    aria-label={isPlaying ? t`Pause video` : t`Play video`}
                                    className={cn(CONTROL_BUTTON_CLASS_NAME, 'hover:scale-110 active:scale-95')}
                                >
                                    {isPlaying ? (
                                        <PauseIcon className="size-5 md:size-6" />
                                    ) : (
                                        <PlayIcon className="size-5 md:size-6" />
                                    )}
                                </button>

                                <div className="group/volume relative flex items-center gap-2">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleMute();
                                        }}
                                        aria-label={isMuted || volume === 0 ? t`Unmute video` : t`Mute video`}
                                        className={CONTROL_BUTTON_CLASS_NAME}
                                    >
                                        {isMuted || volume === 0 ? (
                                            <VolumeOffIcon className="size-5 md:size-6" />
                                        ) : (
                                            <VolumeIcon className="size-5 md:size-6" />
                                        )}
                                    </button>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.1"
                                        value={isMuted ? 0 : isNaN(volume) ? 1 : volume}
                                        onChange={handleVolumeChange}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={t`Video volume`}
                                        className={cn(
                                            RANGE_CLASS_NAME,
                                            'h-1.5 w-0 overflow-hidden focus-visible:w-20 group-hover/volume:w-20',
                                        )}
                                        style={getRangeFillStyle((isMuted ? 0 : isNaN(volume) ? 1 : volume) * 100)}
                                    />
                                </div>

                                {mode === 'live' ? (
                                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
                                        <span className="size-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                                        <Trans>LIVE</Trans>
                                    </div>
                                ) : (
                                    <div className="font-mono text-xs font-medium tabular-nums tracking-wider text-white">
                                        <span>{formatTime(currentTime)}</span>
                                        <span className="mx-1 text-white/40">/</span>
                                        <span className="text-white/60">{formatTime(duration)}</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleFullscreen();
                                    }}
                                    aria-label={isFullscreen ? t`Exit full screen` : t`Full screen`}
                                    className={cn(CONTROL_BUTTON_CLASS_NAME, 'hover:scale-110')}
                                >
                                    {isFullscreen ? (
                                        <MinimizeIcon className="size-5 md:size-6" />
                                    ) : (
                                        <MaximizeIcon className="size-5 md:size-6" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                togglePlay();
                            }}
                            aria-label={isPlaying ? t`Pause GIF` : t`Play GIF`}
                            className={cn(CONTROL_BUTTON_CLASS_NAME, 'hover:scale-110 active:scale-95')}
                        >
                            {isPlaying ? (
                                <PauseIcon className="size-5 md:size-6" />
                            ) : (
                                <PlayIcon className="size-5 md:size-6" />
                            )}
                        </button>
                        <span className="text-micro rounded border border-white/10 bg-white/20 px-1 py-0.5 font-bold uppercase leading-4 tracking-widest text-white">
                            <Trans>GIF</Trans>
                        </span>
                    </div>
                )}
            </div>

            {!showControls && mode === 'video' && isPlaying ? (
                <span className="absolute bottom-4 left-4 text-sm font-semibold text-white">
                    {formatTime(duration - currentTime)}
                </span>
            ) : null}
        </div>
    );
});
