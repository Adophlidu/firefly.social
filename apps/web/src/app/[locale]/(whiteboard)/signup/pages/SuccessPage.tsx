'use client';

import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { Source } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import urlcat from 'urlcat';

import { GamePlayer } from '#/app/[locale]/(whiteboard)/components/Signup/GamePlayer.js';
import { LoggedInSources } from '#/app/[locale]/(whiteboard)/components/Signup/LoggedInSources.js';
import { LoginButton } from '#/app/[locale]/(whiteboard)/components/Signup/LoginButton.js';
import { MusicTogglePlay } from '#/app/[locale]/(whiteboard)/components/Signup/MusicTogglePlay.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import { SuggestedFollowsSection } from '#/app/[locale]/(whiteboard)/components/Signup/SuggestedFollowsSection.js';
import type { SignupOutcome } from '#/app/[locale]/(whiteboard)/signup/hooks/useSignupFlow.js';
import { FIREFLY_MENTION } from '#/constants/mentions.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { bedStead } from '#/fonts/bedStead/index.js';
import { useProfileStoreAll } from '#/hooks/useProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface SuccessPageProps {
    outcome: SignupOutcome;
    onExplore: () => void;
}

/** Step 3.2 (FW-8177): "Identity active" for a new account, "Welcome back" for a returning one. */
export function SuccessPage({ outcome, onExplore }: SuccessPageProps) {
    const { currentProfileSession } = useFireflyProfileStore();
    const accountId = currentProfileSession?.profileId;
    const profileStore = useProfileStoreAll();
    // Email-only signups land on an empty Following feed; social sign-ins bring their follows.
    const hasSocialAccount = SORTED_SOCIAL_SOURCES.some((source) => profileStore[source].accounts.length > 0);
    const { profile } = outcome;

    return (
        <ShadowInAndOut className="no-scrollbar absolute inset-0 z-1 flex flex-col items-center justify-center gap-5 p-6 pt-20 sm:gap-[6.875%] md:flex-row md:pt-6">
            <MusicTogglePlay />
            <GamePlayer avatar={profile.avatar} nickname={profile.nickname} />
            <div className="flex flex-col">
                {profile.nickname ? (
                    <h1 className={cn('text-[32px] text-white', bedStead.className)}>{profile.nickname}</h1>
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
                {!hasSocialAccount ? (
                    <div className="mt-4 w-[min(92vw,420px)] rounded-2xl bg-white/95 p-4 text-left">
                        <p className="text-base font-semibold text-[#171717]">
                            <Trans>Bring your follows</Trans>
                        </p>
                        <p className="mt-1 text-sm text-[#6b6b6b]">
                            <Trans>Bind an account to fill your Following feed.</Trans>
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {([Source.Bsky, Source.Farcaster, Source.Lens] as const).map((source) => (
                                <LoginButton key={source} source={source} variant="chip" />
                            ))}
                        </div>
                        <SuggestedFollowsSection />
                    </div>
                ) : null}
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
