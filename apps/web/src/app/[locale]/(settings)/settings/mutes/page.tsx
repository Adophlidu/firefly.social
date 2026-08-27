'use client';

import { useRouter } from '@bprogress/next';
import { useEffect } from 'react';

export default function Page() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/settings/privacy-and-security');
    }, [router]);
    return null;
}
