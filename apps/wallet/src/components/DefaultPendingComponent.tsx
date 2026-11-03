import FireflyLogo from '@dimensiondev/assets/firefly.logo.svg';
import { Trans } from '@lingui/react/macro';

// Also the SSR shell, so it must read without the stylesheet (e.g. assets 404 mid-deploy):
// width/height="0" keep the logo from filling the frame until the CSS sizes it, and the
// `hidden` class hides the refresh notice only once the CSS has loaded.
// SSR resolves the locale from the request (cookie → Accept-Language), which matches the
// client's activation; suppressHydrationWarning stays as a backstop for rare mismatches
// (e.g. the locale cookie changing between server render and hydration).
export function DefaultPendingComponent() {
    return (
        <div className="fixed inset-0 flex items-center justify-center">
            <FireflyLogo className="size-[150px] animate-pulse" width="0" height="0" />
            <div className="hidden">
                <p suppressHydrationWarning>
                    <Trans>Failed to load the wallet. Please refresh the page.</Trans>
                </p>
                {/* A plain link reloads the frame even when the JS bundle failed too. */}
                <a href="" suppressHydrationWarning>
                    <Trans>Refresh</Trans>
                </a>
            </div>
        </div>
    );
}
