'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef, useState } from 'react';

interface BarcodeDetectorLike {
    detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

function getBarcodeDetector(): (new (options?: { formats: string[] }) => BarcodeDetectorLike) | null {
    if (typeof window === 'undefined') return null;
    const ctor = (
        window as Window & {
            BarcodeDetector?: new (options?: { formats: string[] }) => BarcodeDetectorLike;
        }
    ).BarcodeDetector;
    return ctor ?? null;
}

type Decode = (video: HTMLVideoElement) => Promise<string | undefined>;

// iOS browsers (all WebKit) have no BarcodeDetector, so fall back to decoding canvas frames with jsQR.
const MAX_FRAME_WIDTH = 640;

async function createDecoder(): Promise<Decode> {
    const Detector = getBarcodeDetector();
    if (Detector) {
        try {
            const detector = new Detector({ formats: ['qr_code'] });
            return async (video) => (await detector.detect(video))[0]?.rawValue;
        } catch {
            // qr_code unsupported by this detector build — use jsQR.
        }
    }

    // jsqr's CJS bundle exports the function itself (with a self-referencing `default`) while its typings
    // declare a default export, so the typed namespace nests one level deeper than the runtime.
    const jsQR = (await import('jsqr')).default.default;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    return async (video) => {
        if (!context || !video.videoWidth) return undefined;
        const scale = Math.min(1, MAX_FRAME_WIDTH / video.videoWidth);
        const width = Math.round(video.videoWidth * scale);
        const height = Math.round(video.videoHeight * scale);
        canvas.width = width;
        canvas.height = height;
        context.drawImage(video, 0, 0, width, height);
        const frame = context.getImageData(0, 0, width, height);
        return jsQR(frame.data, width, height, { inversionAttempts: 'dontInvert' })?.data;
    };
}

export const RedeemQrScanner = memo(function RedeemQrScanner({
    onDetect,
    onCancel,
}: {
    onDetect: (raw: string) => void;
    onCancel: () => void;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number>(0);
    const detectedRef = useRef(false);
    const [error, setError] = useState<'unsupported' | 'permission' | 'other' | null>(null);

    const stop = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;

        for (const track of streamRef.current?.getTracks() ?? []) track.stop();

        streamRef.current = null;
        const video = videoRef.current;
        if (video) video.srcObject = null;
    }, []);

    useEffect(() => {
        detectedRef.current = false;
        let cancelled = false;

        const start = async () => {
            if (!navigator.mediaDevices?.getUserMedia) {
                setError('unsupported');
                return;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: false,
                    video: {
                        facingMode: { ideal: 'environment' },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                });
                if (cancelled) {
                    for (const track of stream.getTracks()) track.stop();

                    return;
                }
                streamRef.current = stream;
                const video = videoRef.current;
                if (!video) return;
                video.srcObject = stream;
                await video.play();

                const decode = await createDecoder();
                if (cancelled) return;

                const tick = async () => {
                    if (cancelled || detectedRef.current) return;

                    try {
                        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
                            const raw = (await decode(video))?.trim();
                            if (raw) {
                                detectedRef.current = true;
                                stop();
                                onDetect(raw);
                                return;
                            }
                        }
                    } catch {
                        // Frame can fail while the camera warms up — keep scanning.
                    }

                    rafRef.current = requestAnimationFrame(() => {
                        void tick();
                    });
                };
                rafRef.current = requestAnimationFrame(() => {
                    void tick();
                });
            } catch (err) {
                stop();
                const name = err instanceof DOMException ? err.name : '';
                setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'permission' : 'other');
            }
        };

        void start();
        return () => {
            cancelled = true;
            stop();
        };
    }, [onDetect, stop]);

    return (
        <div className="space-y-4">
            <div className="border-brand-border relative aspect-[3/4] overflow-hidden rounded-2xl border-2 bg-black">
                <video autoPlay className="size-full object-cover" muted playsInline ref={videoRef} />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="size-48 rounded-2xl border-2 border-dashed border-white/80" />
                </div>
            </div>

            {error === 'unsupported' ? (
                <p className="font-fredoka text-center text-xs font-semibold text-amber-800">
                    <Trans>
                        Camera QR scan needs Chrome or Edge on this device. You can also open the voucher link from the
                        system camera.
                    </Trans>
                </p>
            ) : null}
            {error === 'permission' ? (
                <p className="font-fredoka text-center text-xs font-semibold text-red-700">
                    <Trans>Camera permission denied. Allow camera access and try again.</Trans>
                </p>
            ) : null}
            {error === 'other' ? (
                <p className="font-fredoka text-center text-xs font-semibold text-red-700">
                    <Trans>Could not start the camera. Please try again.</Trans>
                </p>
            ) : null}

            {!error ? (
                <p className="font-fredoka text-center text-xs font-semibold text-gray-600">
                    <Trans>Point the camera at the customer&apos;s voucher QR code</Trans>
                </p>
            ) : null}

            <button
                className={classNames(
                    'font-bungee comic-border-thick shadow-comic-sm text-brand-border w-full rounded-2xl bg-white px-4 py-3 text-xs',
                )}
                onClick={() => {
                    stop();
                    onCancel();
                }}
                type="button"
            >
                <Trans>Cancel</Trans>
            </button>
        </div>
    );
});
