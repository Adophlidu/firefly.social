'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';
import urlcat from 'urlcat';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { useComeBack } from '#/hooks/useComeback.js';

const IFRAME_URL = urlcat(SITE_URL, '/prophet-iframe');

export const PredictionCampaignModal = memo(function PredictionCampaignModal() {
    const { t } = useLingui();
    const onClose = useComeBack();
    const [showIframe, setShowIframe] = useState(false);
    const frameRef = useBridgeFrameRef('activity');

    useEffect(() => {
        if (IS_MOBILE_DEVICE && nativeBridgeProvider.supported) {
            window.location.replace(IFRAME_URL);
        } else {
            setShowIframe(true);
        }
    }, []);

    return (
        <div className="fixed inset-0 z-modal flex flex-col bg-black/50 backdrop-blur-sm">
            <div className="hidden h-10 shrink-0 items-center justify-end md:flex">
                <CloseButton
                    className="mr-2 cursor-pointer text-white hover:opacity-80"
                    size="lg"
                    onClick={() => onClose()}
                    aria-label={t`Close`}
                />
            </div>
            <div className="relative flex-1 bg-white md:rounded-t-[32px]">
                {showIframe ? (
                    <iframe ref={frameRef} src={IFRAME_URL} className="size-full md:rounded-t-[32px]" />
                ) : null}
            </div>
        </div>
    );
});
