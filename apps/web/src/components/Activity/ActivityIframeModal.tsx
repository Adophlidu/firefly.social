'use client';

import { useRouter } from '@bprogress/next';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { takeSiteLocaleChanged } from '#/helpers/siteLocaleChange.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { useComeBack } from '#/hooks/useComeback.js';

interface ActivityIframeModalProps {
    /** Site-relative url of the activity page to embed. */
    src: string;
    title?: string;
    onClose: () => void;
    /** Dark theme: transparent surface + light spinner, matching the legacy campaign pages. */
    dark?: boolean;
}

/**
 * Fullscreen overlay embedding an admin-configured activity page. Generalized
 * from DotaModal/PredictionCampaignModal — those are route-mounted pages with
 * hardcoded urls; this one is opened from in-page state and takes src/onClose
 * as props, so new campaigns need no web redeploy.
 */
export const ActivityIframeModal = memo(function ActivityIframeModal({
    onClose,
    src,
    title,
    dark = false,
}: ActivityIframeModalProps) {
    const { t } = useLingui();
    const router = useRouter();
    const [isLoaded, setIsLoaded] = useState(false);
    const [showIframe, setShowIframe] = useState(false);
    const frameRef = useBridgeFrameRef('activity');

    useEffect(() => {
        if (IS_MOBILE_DEVICE && nativeBridgeProvider.supported) {
            window.location.replace(src);
        } else {
            setShowIframe(true);
        }

        document.documentElement.classList.add('no-scrollbar');
        return () => {
            document.documentElement.classList.remove('no-scrollbar');
        };
    }, [src]);

    useEffect(() => {
        return () => {
            if (takeSiteLocaleChanged()) router.refresh();
        };
    }, [router]);

    return (
        <div className="fixed inset-0 z-modal flex flex-col bg-black/50 backdrop-blur-sm">
            <div className="hidden h-10 shrink-0 items-center justify-end md:flex">
                <CloseButton
                    className="mr-2 cursor-pointer text-white hover:opacity-80"
                    size="lg"
                    onClick={onClose}
                    aria-label={t`Close`}
                />
            </div>
            <div className={cn('relative flex-1 overflow-hidden md:rounded-t-[32px]', dark ? undefined : 'bg-white')}>
                {!isLoaded ? (
                    <div className="flex size-full items-center justify-center">
                        <LoadingIcon className={dark ? 'text-white' : 'text-main'} size="xl" />
                    </div>
                ) : null}
                {showIframe ? (
                    <iframe
                        ref={frameRef}
                        src={src}
                        className="size-full md:rounded-t-[32px]"
                        title={title ?? 'Firefly Activity'}
                        onLoad={() => {
                            setIsLoaded(true);
                        }}
                    />
                ) : null}
            </div>
        </div>
    );
});

/**
 * Route-mounted variant for /event/[name]: the whole page is the overlay and
 * closing navigates back (or to the feed on a cold open), matching the
 * hardcoded DotaModal/PredictionCampaignModal pages.
 */
export const RoutedActivityIframeModal = memo(function RoutedActivityIframeModal(
    props: Omit<ActivityIframeModalProps, 'onClose'>,
) {
    const onClose = useComeBack();
    return <ActivityIframeModal {...props} onClose={onClose} />;
});
