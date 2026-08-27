'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute } from '@dimensiondev/enums';
import { hasLocalePrefix } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname } from 'next/navigation.js';
import { memo, useEffect } from 'react';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { writeHomeSessionHint } from '#/helpers/homeSessionHint.js';

/** Final signed-out transition after HomeAccessReadyBoundary has restored and validated the real store. */
export const HomeSessionRecovery = memo(function HomeSessionRecovery() {
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        writeHomeSessionHint('0');
        const localePrefix = hasLocalePrefix(pathname) ? `/${pathname.split('/')[1]}` : '';
        router.replace(`${localePrefix}${PageRoute.Signup}`);
    }, [pathname, router]);

    return <FollowingFeedSkeleton />;
});
