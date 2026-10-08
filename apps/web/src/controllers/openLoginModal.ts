import { SessionType, SignupStep, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { bom } from '@dimensiondev/utils/bom';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';
import { openCreateFireflyAccountGuideModal } from '#/controllers/openCreateFireflyAccountGuideModal.js';
import { getCurrentAvailableSources } from '#/helpers/getCurrentAvailableSources.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { buildSignupPath } from '#/helpers/signupNextPath.js';
import type { LoginModalCloseProps, LoginModalOpenProps } from '#/modals/LoginModal/refs.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';

export function openLoginModal(props: LoginModalOpenProps | void) {
    dispatchModalEvent('login-modal', 'open', props);
}

export function closeLoginModal() {
    dispatchModalEvent('login-modal', 'close', undefined);
}

export function openAndWaitForCloseLoginModal(props?: LoginModalOpenProps) {
    return openAndWaitForCloseModalEvent('login-modal', props) as Promise<LoginModalCloseProps>;
}

/**
 * Opens the login modal, or, when the signup flow is enabled, routes the user
 * into it: a signed-out user goes straight to the full-screen "Pick a way to
 * sign in" step (FW-8177) with the current page as `?next=`, the same way the
 * proxy sends signed-out visitors there, so the flow returns them here when it
 * is done; a signed-in user without a Firefly profile gets the "Create your
 * Firefly Profile" guide first.
 */
export function openLoginModalWithGuard(props: LoginModalOpenProps | void, forceOpen = false) {
    if (envs.external.NEXT_PUBLIC_FORCE_SIGNUP !== STATUS.Enabled || forceOpen) {
        openLoginModal(props);
        return;
    }

    const { preferences } = usePreferencesState.getState();
    const sources = getCurrentAvailableSources();
    const accountId = getSessionFromStorage(SessionType.Firefly)?.profileId;

    if (!accountId && !sources.length) {
        if (!bom.location) {
            openLoginModal(props);
            return;
        }
        bom.location.href = buildSignupPath(
            `${stripLocalePathname(bom.location.pathname)}${bom.location.search}`,
            SignupStep.LoginSocialPlatform,
        );
        return;
    }

    const hasChecked = preferences.FIREFLY_ACCOUNT_CHECKED_MAP[accountId || ''];
    if (hasChecked || sources.length) {
        openLoginModal(props);
        return;
    }

    openCreateFireflyAccountGuideModal();
}
