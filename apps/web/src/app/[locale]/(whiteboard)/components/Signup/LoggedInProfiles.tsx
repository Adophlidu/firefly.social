import { SORTED_THIRD_PARTY_SOURCES_IN_URL } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { Fragment } from 'react';

import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useProfileStoreAll } from '#/hooks/useProfileStore.js';
import { formatThirdPartyProfileName } from '#/providers/lens/formatThirdPartyProfileName.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

interface LoggedInProfilesProps {
    source: SocialSource;
}

const bgColor: Record<SocialSource, string> = {
    [Source.Lens]: '#00B641',
    [Source.Farcaster]: '#855DCD',
    [Source.Twitter]: '#000000',
    [Source.Bsky]: '#0A7AFF',
};

export function LoggedInProfiles({ source }: LoggedInProfilesProps) {
    const profileStore = useProfileStoreAll();
    const accounts = profileStore[source]?.accounts;

    if (!accounts?.length) return null;

    return (
        <Fragment>
            {accounts.map((account) => (
                <div
                    key={`${account.profile.source}-${account.profile.profileId}`}
                    className="flex items-center rounded-3xl p-3"
                    style={{ backgroundColor: bgColor[source] }}
                >
                    <SocialSourceIcon colorful mono source={source} />
                    <span className="ml-2 mr-4 text-base font-medium text-white">@{account.profile.handle || '-'}</span>
                </div>
            ))}
        </Fragment>
    );
}

export function LoggedInProfilesThirdParty() {
    const { accounts } = useThirdPartyProfileStore();
    const { data } = useAllConnections();

    if (!accounts.length) return null;

    return (
        <Fragment>
            {SORTED_THIRD_PARTY_SOURCES_IN_URL.map((sourceInUrl) => {
                const account = data ? formatAccountFromConnections(sourceInUrl, data.__origin__) : null;

                return account ? (
                    <div
                        key={`${account.profile.profileSource}-${account.profile.profileId}`}
                        style={{ backgroundColor: 'rgba(94, 105, 255, 0.50)' }}
                        className="flex items-center rounded-3xl p-3"
                    >
                        <ProfileSourceIcon source={account.profile.profileSource} size={20} />
                        <span className="ml-2 mr-4 text-base font-medium text-white">
                            {formatThirdPartyProfileName(account.profile) || '-'}
                        </span>
                    </div>
                ) : null;
            })}
        </Fragment>
    );
}
