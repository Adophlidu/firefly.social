'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { memo, useEffect, useState } from 'react';
import urlcat from 'urlcat';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { useComeBack } from '#/hooks/useComeback.js';

const IFRAME_URL = urlcat(SITE_URL, '/dota-iframe');

export const DotaModal = memo(function DotaModal() {
    const onClose = useComeBack();
    const [isLoaded, setIsLoaded] = useState(false);
    const [showIframe, setShowIframe] = useState(false);

    useEffect(() => {
        if (IS_MOBILE_DEVICE && nativeBridgeProvider.supported) {
            window.location.replace(IFRAME_URL);
        } else {
            setShowIframe(true);
        }

        document.documentElement.classList.add('no-scrollbar');
        return () => {
            document.documentElement.classList.remove('no-scrollbar');
        };
    }, []);

    return (
        <div className="fixed inset-0 z-modal flex flex-col bg-black/50 backdrop-blur-sm">
            <div className="hidden h-10 shrink-0 items-center justify-end md:flex">
                <CloseButton
                    className="mr-2 cursor-pointer text-white hover:opacity-80"
                    size={24}
                    onClick={() => onClose()}
                    aria-label="Close"
                />
            </div>
            <div className="relative flex-1 overflow-hidden md:rounded-t-[32px]">
                {!isLoaded ? (
                    <div className="flex size-full items-center justify-center">
                        <LoadingIcon className="text-white" size={40} />
                    </div>
                ) : null}
                {showIframe ? (
                    <iframe
                        src={IFRAME_URL}
                        className="size-full md:rounded-t-[32px]"
                        title="Dota 2 The International"
                        onLoad={() => {
                            setIsLoaded(true);
                        }}
                    />
                ) : null}
            </div>
        </div>
    );
});
