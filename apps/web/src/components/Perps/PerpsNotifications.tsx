'use client';

import { useEffect } from 'react';

import { usePerpsOrderSharePrompt } from '#/components/Perps/hooks/usePerpsOrderSharePrompt.js';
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

    usePerpsOrderSharePrompt((isLogin && evm) || undefined);

    return null;
}
