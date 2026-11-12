import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

/** Signed in to Firefly at all: a social profile, or a Firefly session without one (email signup). */
export function useIsSignedIn() {
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    return isLogin || isLoginFirefly;
}
