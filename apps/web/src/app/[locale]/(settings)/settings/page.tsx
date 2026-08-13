'use client';

import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { useEffect } from 'react';

import { SettingsList } from '#/app/[locale]/(settings)/components/SettingsList.js';
import { useRouter } from '#/esm/navigation.js';

export default function Settings() {
    const router = useRouter();
    const isDesktop = useIsLarge();

    useEffect(() => {
        if (isDesktop) router.replace('/settings/general');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isDesktop]);

    if (isDesktop) return null;

    // mobile
    return (
        <main className="flex w-full">
            <SettingsList />
        </main>
    );
}
