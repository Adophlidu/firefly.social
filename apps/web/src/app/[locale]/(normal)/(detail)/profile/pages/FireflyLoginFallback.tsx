'use client';

import { Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { redirect, useSearchParams } from 'next/navigation.js';

import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getFireflyProfileHandle } from '#/helpers/getFireflyProfileHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrl } from '#/helpers/resolveSource.js';
import { useCurrentFireflyProfilesAll } from '#/hooks/useCurrentFireflyProfiles.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

export function FireflyLoginFallback() {
    const profileAll = useCurrentFireflyProfilesAll();
    const isLoginFirefly = useIsLoginFirefly();
    const searchParam = useSearchParams();
    const source = resolveSourceFromUrl(searchParam.get('source') || '');

    if (profileAll.length > 0) {
        const profile = profileAll.find((x) => x.identity.source === source) || profileAll[0];
        if (isSocialSource(profile.identity.source)) {
            redirect(
                getProfileUrl({
                    source: profile.identity.source,
                    profileId: profile.identity.id,
                    handle: getFireflyProfileHandle(profile),
                }),
            );
        }
    }

    return (
        <div className="flex w-full flex-col items-center">
            <NavigatorBar />
            {isLoginFirefly ? (
                // Signed in (e.g. email) but no social account yet: asking to sign in again is wrong.
                <NotLoginFallback
                    source={Source.Posts}
                    message={<Trans>Connect X, Farcaster, Lens or Bluesky to set up your profile.</Trans>}
                    actionLabel={<Trans>Connect an account</Trans>}
                />
            ) : (
                <NotLoginFallback source={Source.Posts} />
            )}
        </div>
    );
}
