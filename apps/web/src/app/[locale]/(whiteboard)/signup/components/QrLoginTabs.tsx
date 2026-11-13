'use client';

import FireflyLogo from '@dimensiondev/assets/firefly-pixel-mono.svg';
import OrbLogo from '@dimensiondev/assets/orb-mono.svg';
import { SignupStep } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { FireflyAppQrLogin } from '#/components/Login/FireflyAppQrLogin.js';
import { OrbQrLogin } from '#/components/Login/OrbQrLogin.js';
import { IS_MOBILE_DEVICE } from '#/constants/browser.js';

type QrTab = 'firefly' | 'orb';

/** Figma: a 144px code, 40px tabs 8px apart, 12px between the tabs, the caption and the code */
const QR_SIZE = 144;
/**
 * the tabs are monochrome: black in a bordered gray box when active, gray on nothing otherwise. Each
 * names its app: two bare logos did not say which is which, or what Orb is (#11829 SU5).
 */
const TAB_CLASS = 'flex h-10 items-center justify-center gap-2 rounded-[10px] border px-3 text-sm font-medium';
const TAB_ACTIVE_CLASS = 'border-[#08090A] bg-[#EAEDF0] text-[#08090A]';
const TAB_INACTIVE_CLASS = 'border-transparent text-[#868F97]';

/**
 * Firefly App / Orb App tabs with an inline QR code (Figma "Pick a way to sign in").
 * Only the active tab is mounted so a single poller runs at a time.
 */
export const QrLoginTabs = memo(function QrLoginTabs() {
    const [tab, setTab] = useState<QrTab>('firefly');
    // the device is only known on the client; keep the server markup for the first render
    const isMobile = useMounted() && IS_MOBILE_DEVICE;

    return (
        <div className="flex w-full flex-col items-center gap-3">
            <div className="flex items-center gap-2">
                <ClickableButton
                    className={cn(TAB_CLASS, tab === 'firefly' ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS)}
                    aria-pressed={tab === 'firefly'}
                    onClick={() => setTab('firefly')}
                >
                    <FireflyLogo width={18} height={24} aria-hidden />
                    Firefly App
                </ClickableButton>
                <ClickableButton
                    className={cn(TAB_CLASS, tab === 'orb' ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS)}
                    aria-pressed={tab === 'orb'}
                    onClick={() => setTab('orb')}
                >
                    <OrbLogo width={24} height={24} aria-hidden />
                    Orb App
                </ClickableButton>
            </div>
            <p className="text-sm font-medium text-[#6b6b6b]">
                {isMobile ? (
                    <Trans>Open the app to access your account</Trans>
                ) : tab === 'firefly' ? (
                    <Trans>Scan QR code by Firefly app to access your account</Trans>
                ) : (
                    <Trans>Scan QR code by Orb app to access your account</Trans>
                )}
            </p>
            {/* fixed to the Firefly layout (code + pair code line) so switching tabs does not move the rows below;
                phones show the open-app button instead of a code, which needs far less room (#11829 SU1) */}
            <div
                className={cn(
                    'flex w-full flex-col items-center justify-center gap-3 text-center text-xs text-[#6b6b6b]',
                    isMobile ? 'h-24' : 'h-[180px]',
                )}
            >
                {tab === 'firefly' ? (
                    <FireflyAppQrLogin
                        size={QR_SIZE}
                        variant="bare"
                        showPairCode="inline"
                        returnStep={SignupStep.LoginSocialPlatform}
                    />
                ) : (
                    <OrbQrLogin size={QR_SIZE} />
                )}
            </div>
        </div>
    );
});
