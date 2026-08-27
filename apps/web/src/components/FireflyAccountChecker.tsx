'use client';

import { PageRoute } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { usePathname } from 'next/navigation.js';
import { useEffect } from 'react';

import { useHomeSessionLifecycle } from '#/components/HomeSessionCoordinator.js';
import { openCreateFireflyAccountGuideModal } from '#/controllers/openCreateFireflyAccountGuideModal.js';
import { isPathnameForceRedirect } from '#/helpers/isPathnameForceRedirect.js';
import { useCheckFireflyAccount } from '#/hooks/useCheckFireflyAccount.js';
import { useCurrentProfiles } from '#/hooks/useCurrentProfile.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

// Wait for the page to settle before auto-showing the guide modal.
const GUIDE_MODAL_DELAY = 3_000;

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
        if (hasLoggedIn) {
            const timer = setTimeout(openCreateFireflyAccountGuideModal, GUIDE_MODAL_DELAY);
            return () => clearTimeout(timer);
        }
        bom.location.href = PageRoute.Signup;
        return;
    }, [pathname, hasFireflyAccount, isLoading, isForceRedirect, hasLoggedIn, isForbiddenError]);

    return null;
}
