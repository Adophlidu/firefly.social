'use client';

import { PageRoute } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { usePathname } from 'next/navigation.js';
import { useEffect } from 'react';

import { useHomeSessionLifecycle } from '#/components/HomeSessionCoordinator.js';
import { isPathnameForceRedirect } from '#/helpers/isPathnameForceRedirect.js';
import { useCheckFireflyAccount } from '#/hooks/useCheckFireflyAccount.js';
import { useCurrentProfiles } from '#/hooks/useCurrentProfile.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

export function FireflyAccountChecker() {
    const { hasFireflyAccount, isLoading } = useCheckFireflyAccount();
    const profiles = useCurrentProfiles();
    const { accounts } = useThirdPartyProfileStore();
    const pathname = usePathname();
    const { isForbiddenError } = useHomeSessionLifecycle();

    const isForceRedirect = isPathnameForceRedirect(pathname);
    const hasLoggedIn = profiles.length > 0 || accounts.length > 0;
    useEffect(() => {
        if (!bom?.location) return;
        if (hasFireflyAccount || isLoading) return;
        if (!isForceRedirect) return;
        if (isForbiddenError) return;
        // /following/posts is already gated to signup when signed out.
        // Do not also open the create-profile guide modal on this route.
        if (hasLoggedIn) return;
        bom.location.href = PageRoute.Signup;
    }, [pathname, hasFireflyAccount, isLoading, isForceRedirect, hasLoggedIn, isForbiddenError]);

    return null;
}
