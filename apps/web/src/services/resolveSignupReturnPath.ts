import { PageRoute, type SignupStep } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { SIGNUP_STEP_PARAM } from '#/helpers/signupNextPath.js';
import { useSignupFlowStore } from '#/store/useSignupFlowStore.js';

/**
 * Remember the /signup step a redirect-based login (Telegram bot, mobile app
 * scan) should come back to. The rest of the current query, `?next=` included,
 * travels along; `undefined` forgets a step remembered earlier.
 */
export function rememberSignupReturnStep(step: SignupStep | undefined) {
    if (!step) {
        useSignupFlowStore.getState().setReturnPath(null);
        return;
    }
    const params = new URLSearchParams(bom.location?.search);
    params.set(SIGNUP_STEP_PARAM, step);
    useSignupFlowStore.getState().setReturnPath(`${PageRoute.Signup}?${params.toString()}`);
}

/** Remember any same-site page (e.g. /chat) for a redirect-based login to come back to. */
export function rememberAuthReturnPath(path: string) {
    useSignupFlowStore.getState().setReturnPath(path);
}

/**
 * Where such a login lands afterwards: back into the /signup step it left, or
 * `fallback` (home by default). Consumes the stored path so a later unrelated
 * login does not bounce into /signup.
 */
export function resolveSignupReturnPath(fallback: string = PageRoute.Home) {
    const { returnPath, setReturnPath } = useSignupFlowStore.getState();
    if (!returnPath) return fallback;
    setReturnPath(null);
    return returnPath;
}
