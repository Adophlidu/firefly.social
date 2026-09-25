import MiniLogo from '@dimensiondev/assets/miniLogo.svg';
import { PageRoute } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';

// Privacy policy and terms: a standalone reading column without the app shell.
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen w-full bg-primaryBottom text-main">
            <div className="mx-auto w-full max-w-[762px] px-4">
                <header className="flex h-14 items-center justify-between border-b border-line">
                    <Link href={PageRoute.Home} aria-label="Firefly">
                        <MiniLogo width={22} height={29} />
                    </Link>
                    <Link href={PageRoute.Home} className="text-medium font-medium text-highlight hover:underline">
                        <Trans>Browse Firefly</Trans> →
                    </Link>
                </header>
                <main>{children}</main>
            </div>
        </div>
    );
}
