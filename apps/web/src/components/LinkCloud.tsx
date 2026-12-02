'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { PageRoute } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { Trans } from '@lingui/react/macro';
import { compact } from 'lodash-es';

import { Link } from '#/components/Link.js';

export function LinkCloud() {
    const links = [
        {
            name: IS_PRODUCTION ? null : envs.shared.VERSION ? `v${envs.shared.VERSION}` : 'Logs',
            link: '/next-debug.log',
            visible: !IS_PRODUCTION,
        },
        { name: <Trans>Communities</Trans>, link: '/settings/more', self: true, visible: true },
        {
            name: <Trans>Feedback</Trans>,
            link: 'https://t.me/fireflyapp',
            visible: true,
        },
        {
            name: <Trans>Privacy Policy</Trans>,
            link: PageRoute.PrivacyPolicy,
            self: true,
            visible: true,
        },
        {
            name: <Trans>Terms of Service</Trans>,
            link: PageRoute.TermsOfService,
            self: true,
            visible: true,
        },
        {
            name: <Trans>Download App</Trans>,
            link: `${SITE_URL_OFFICIAL}/about`,
            visible: true,
        },
        {
            name: <Trans>About</Trans>,
            link: `${SITE_URL_OFFICIAL}/about?utm_source=web`,
            visible: true,
        },
    ];

    return (
        <nav className="flex flex-wrap gap-x-[12px] gap-y-2 px-3 pb-20 text-xs text-second lg:px-0">
            <span className="font-bold text-gray-500 dark:text-gray-400">© {2026} Firefly</span>
            {compact(links)
                .filter((item) => item.visible)
                .map(({ name, link, self }, index) =>
                    link ? (
                        <Link
                            key={`${link}${index}`}
                            href={link}
                            className="font-medium outline-offset-4 hover:underline"
                            target={self ? '_self' : '_blank'}
                            prefetch={false}
                        >
                            {name}
                        </Link>
                    ) : (
                        <span key={link} className="font-medium">
                            {name}
                        </span>
                    ),
                )}
        </nav>
    );
}
