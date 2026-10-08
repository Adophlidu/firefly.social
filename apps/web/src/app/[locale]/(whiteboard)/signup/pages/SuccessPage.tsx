'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import urlcat from 'urlcat';

import { GamePlayer } from '#/app/[locale]/(whiteboard)/components/Signup/GamePlayer.js';
import { LoggedInSources } from '#/app/[locale]/(whiteboard)/components/Signup/LoggedInSources.js';
import { MusicTogglePlay } from '#/app/[locale]/(whiteboard)/components/Signup/MusicTogglePlay.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import type { SignupOutcome } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { FIREFLY_MENTION } from '#/constants/mentions.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { bedStead } from '#/fonts/bedStead/index.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface SuccessPageProps {
    outcome: SignupOutcome;
    onExplore: () => void;
}

/** Step 3.2 (FW-8177): "Identity active" for a new account, "Welcome back" for a returning one. */
export function SuccessPage({ outcome, onExplore }: SuccessPageProps) {
    const { currentProfileSession } = useFireflyProfileStore();
    const accountId = currentProfileSession?.profileId;
    const { profile } = outcome;

    return (
        <ShadowInAndOut className="no-scrollbar absolute inset-0 z-1 flex flex-col items-center justify-center gap-5 p-6 pt-20 sm:gap-[6.875%] md:flex-row md:pt-6">
            <MusicTogglePlay />
            <GamePlayer avatar={profile.avatar} nickname={profile.nickname} />
            <div className="flex flex-col">
                {profile.nickname ? (
                    <h1 className={classNames('text-[32px] text-white', bedStead.className)}>{profile.nickname}</h1>
                ) : null}
                <p className="text-lg font-bold text-white">
                    {outcome.kind === 'welcome_back' ? (
                        <Trans>Welcome back to Firefly!</Trans>
                    ) : (
                        <Trans>Your Firefly Identity is now active.</Trans>
                    )}
                </p>
                <SquareButton className="mt-6 sm:mt-12" onClick={onExplore}>
                    <span className="text-base font-medium text-white">
                        <Trans>Explore now</Trans>
                    </span>
                </SquareButton>
                {accountId ? (
                    <SquareButton
                        colorMode="light"
                        className="mt-6"
                        onClick={() => {
                            openComposeModal({
                                type: 'compose',
                                chars: [
                                    'Create your Firefly account now! Join the Web3-native social experience. ',
                                    FIREFLY_MENTION,
                                    ' #Web3social\r\n',
                                    urlcat(SITE_URL, '/profile/:accountId', { accountId }),
                                ],
                            });
                        }}
                    >
                        <span className="text-base font-medium text-[#171717]">
                            <Trans>Share to</Trans>
                        </span>
                        <LoggedInSources />
                    </SquareButton>
                ) : null}
            </div>
        </ShadowInAndOut>
    );
}
