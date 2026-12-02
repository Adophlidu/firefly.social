'use client';

import { useRouter } from '@bprogress/next';
import { Loading } from '@dimensiondev/ui/Loading';
import { useEffect } from 'react';

import { useDefaultBookmarkUrl } from '#/hooks/useDefaultBookmarkUrl.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useBskyProfileStore } from '#/store/useProfileStore/useBskyProfileStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

export default function Page() {
    const router = useRouter();
    const bookmarkUrl = useDefaultBookmarkUrl();
    const lensHydrated = usePersistHydrated(useLensProfileStore);
    const farcasterHydrated = usePersistHydrated(useFarcasterProfileStore);
    const bskyHydrated = usePersistHydrated(useBskyProfileStore);
    const hydrated = lensHydrated && farcasterHydrated && bskyHydrated;

    useEffect(() => {
        // Wait for persisted sessions so the redirect picks a source the user is signed in to.
        if (hydrated) router.replace(bookmarkUrl);
    }, [hydrated, bookmarkUrl, router]);

    return <Loading />;
}
