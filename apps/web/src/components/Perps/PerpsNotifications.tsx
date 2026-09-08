'use client';

import { useEffect } from 'react';

import { startPerpsNotifications } from '#/components/Perps/startPerpsNotifications.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { usePrivyAddresses } from '#/hooks/usePrivyAddresses.js';

export function PerpsNotifications() {
    const isLogin = useIsLoginFirefly();
    const { evm } = usePrivyAddresses();

    useEffect(() => {
        if (!isLogin || !evm) return;
        return startPerpsNotifications(evm as `0x${string}`);
    }, [evm, isLogin]);

    return null;
}
