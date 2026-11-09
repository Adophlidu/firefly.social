'use client';

import { SignupStep, Source } from '@dimensiondev/enums';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useMemo } from 'react';

import { Card, CardOverlay } from '#/app/[locale]/(whiteboard)/components/Signup/Card.js';
import {
    LoggedInProfiles,
    LoggedInProfileThirdParty,
    useThirdPartyConnectedAccount,
} from '#/app/[locale]/(whiteboard)/components/Signup/LoggedInProfiles.js';
import { LoginButton } from '#/app/[locale]/(whiteboard)/components/Signup/LoginButton.js';
import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import { SuggestedFollowsSection } from '#/app/[locale]/(whiteboard)/components/Signup/SuggestedFollowsSection.js';
import { useAllConnectionsFormattedWithProfiles } from '#/hooks/useAllConnectionsFormattedWithProfiles.js';
import { useProfileStoreAll } from '#/hooks/useProfileStore.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { getProfileIdsFromSocialConnections } from '#/services/getSocialConnectionsWithProfile.js';

/** Figma order: X, Lens / Farcaster, Bluesky / Google, Email / Apple ID, Telegram */
const CONNECT_ACCOUNT_SOURCES = [
    Source.Twitter,
    Source.Lens,
    Source.Farcaster,
    Source.Bsky,
    Source.Google,
    Source.Email,
    Source.Apple,
    Source.Telegram,
] as const;

type SocialConnectSource = Source.Twitter | Source.Lens | Source.Farcaster | Source.Bsky;
type ThirdPartyConnectSource = Source.Google | Source.Email | Source.Apple | Source.Telegram;

interface ConnectAccountsPageProps {
    busy: boolean;
    /** undefined when there is no earlier check step to go back to */
    onBack?: () => void;
    onNext: () => Promise<void>;
}

/** one grid cell per platform: the bound accounts, or the "+" button */
function SocialSlot({ source, connectedProfiles }: { source: SocialConnectSource; connectedProfiles: Profile[] }) {
    const profileStore = useProfileStoreAll();
    const bound = (profileStore[source]?.accounts.length ?? 0) > 0 || connectedProfiles.length > 0;
    return bound ? (
        <LoggedInProfiles source={source} connectedProfiles={connectedProfiles} />
    ) : (
        <LoginButton source={source} returnStep={SignupStep.ConnectAccounts} />
    );
}

function ThirdPartySlot({ source }: { source: ThirdPartyConnectSource }) {
    const account = useThirdPartyConnectedAccount(source);
    return account ? (
        <LoggedInProfileThirdParty source={source} />
    ) : (
        <LoginButton source={source} returnStep={SignupStep.ConnectAccounts} />
    );
}

/** Step 2.2 (FW-8177): recommend linking more accounts; "Next" is always enabled. */
export function ConnectAccountsPage({ busy, onBack, onNext }: ConnectAccountsPageProps) {
    const { data } = useAllConnectionsFormattedWithProfiles();

    // profiles connected on the server (e.g. an existing user who signed in with Google),
    // matched against the server's `connected` list rather than a per-item flag
    const connectedProfiles = useMemo(() => {
        const result: Record<SocialConnectSource, Profile[]> = {
            [Source.Twitter]: [],
            [Source.Lens]: [],
            [Source.Farcaster]: [],
            [Source.Bsky]: [],
        };
        if (!data?.social) return result;

        for (const group of data.socialConnections ?? []) {
            const source = group.source as SocialConnectSource;
            if (!(source in result)) continue;
            const connected = new Set(
                getProfileIdsFromSocialConnections(source, {
                    ...data.social,
                    [source]: { ...data.social[source], unconnected: [] },
                }).map((id) => id.toLowerCase()),
            );
            result[source] = group.items
                .filter(({ profile }) => connected.has(profile.profileId.toLowerCase()))
                .map((x) => x.profile);
        }

        return result;
    }, [data?.social, data?.socialConnections]);

    return (
        <ShadowInAndOut className="absolute inset-0 z-1 flex items-center justify-center overflow-hidden">
            <Card>
                {busy ? (
                    <CardOverlay className="flex items-center justify-center bg-white/80">
                        <LoadingIcon size="xl" className="text-[#171717]" />
                    </CardOverlay>
                ) : null}
                <div className="flex h-full flex-col p-3 md:p-12">
                    <div className="flex h-6 shrink-0 items-center bg-white">
                        {onBack ? (
                            <BackButton
                                className="-m-1.5 hover:bg-black/5 active:bg-black/5"
                                IconProps={{ className: 'text-[#171717]' }}
                                onClick={onBack}
                            />
                        ) : null}
                    </div>
                    <div className="no-scrollbar min-h-0 w-full flex-1 overflow-y-auto">
                        <div className="mt-4 text-center">
                            <h1 className="text-2xl font-semibold text-[#171717]">
                                <Trans>Connect more accounts</Trans>
                            </h1>
                            <p className="mt-2 text-sm font-medium text-[#6b6b6b]">
                                <Trans>
                                    Link your existing social profiles to find friends, sync your feed, and build your
                                    decentralized identity.
                                </Trans>
                            </p>
                        </div>
                        <div className="mt-6 flex flex-wrap justify-center gap-6">
                            {CONNECT_ACCOUNT_SOURCES.map((source) =>
                                source === Source.Twitter ||
                                source === Source.Lens ||
                                source === Source.Farcaster ||
                                source === Source.Bsky ? (
                                    <SocialSlot
                                        key={source}
                                        source={source}
                                        connectedProfiles={connectedProfiles[source]}
                                    />
                                ) : (
                                    <ThirdPartySlot key={source} source={source} />
                                ),
                            )}
                        </div>
                        <SuggestedFollowsSection />
                    </div>
                    <div className="h-14 w-full shrink-0 bg-white pt-2 text-center">
                        <SquareButton colorMode="dark" onClick={() => onNext()}>
                            <span className="text-base font-medium text-white">
                                <Trans>Next</Trans>
                            </span>
                        </SquareButton>
                    </div>
                </div>
            </Card>
        </ShadowInAndOut>
    );
}
