import type { SocialSource, ThirdPartySource } from '@dimensiondev/enums';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { Fragment, useMemo } from 'react';

import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useProfileStoreAll } from '#/hooks/useProfileStore.js';
import { formatThirdPartyProfileName } from '#/providers/lens/formatThirdPartyProfileName.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface LoggedInProfilesProps {
    source: SocialSource;
    /** profiles connected on the server but not logged in locally (rendered after the local ones) */
    connectedProfiles?: Profile[];
}

const bgColor: Record<SocialSource, string> = {
    [Source.Lens]: '#00B641',
    [Source.Farcaster]: '#855DCD',
    [Source.Twitter]: '#000000',
    [Source.Bsky]: '#0A7AFF',
};

const THIRD_PARTY_BG_COLOR = 'rgba(94, 105, 255, 0.50)';

const thirdPartySourceInUrl = {
    [Source.Google]: SourceInURL.Google,
    [Source.Apple]: SourceInURL.Apple,
    [Source.Telegram]: SourceInURL.Telegram,
    [Source.Email]: SourceInURL.Email,
} as const satisfies Record<ThirdPartySource, SourceInURL>;

export function LoggedInProfiles({ source, connectedProfiles }: LoggedInProfilesProps) {
    const profileStore = useProfileStoreAll();
    const accounts = profileStore[source]?.accounts;

    const profiles = useMemo(() => {
        const local = accounts?.map((account) => account.profile) ?? [];
        const remote = (connectedProfiles ?? []).filter((profile) => !local.some((x) => isSameProfile(x, profile)));
        return [...local, ...remote];
    }, [accounts, connectedProfiles]);

    if (!profiles.length) return null;

    return (
        <Fragment>
            {profiles.map((profile) => (
                <div
                    key={`${profile.source}-${profile.profileId}`}
                    className="flex items-center rounded-3xl p-3"
                    style={{ backgroundColor: bgColor[source] }}
                >
                    <SocialSourceIcon colorful mono source={source} />
                    <span className="ml-2 mr-4 text-base font-medium text-white">@{profile.handle || '-'}</span>
                </div>
            ))}
        </Fragment>
    );
}

/** the bound third-party account of one source (Google, Apple, Telegram or Email), if any */
export function useThirdPartyConnectedAccount(source: ThirdPartySource) {
    const { data } = useAllConnections();
    return data ? formatAccountFromConnections(thirdPartySourceInUrl[source], data.__origin__) : undefined;
}

export function LoggedInProfileThirdParty({ source }: { source: ThirdPartySource }) {
    const account = useThirdPartyConnectedAccount(source);
    if (!account) return null;

    return (
        <div style={{ backgroundColor: THIRD_PARTY_BG_COLOR }} className="flex items-center rounded-3xl p-3">
            <ProfileSourceIcon source={source} size={24} />
            <span className="ml-2 mr-4 text-base font-medium text-white">
                {formatThirdPartyProfileName(account.profile) || '-'}
            </span>
        </div>
    );
}
