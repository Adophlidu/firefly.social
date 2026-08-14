import type { PredictionPlatform } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useEffect, useRef } from 'react';

import { queryClient } from '#/configs/queryClient.js';

interface Options {
    platform: PredictionPlatform;
    disabled: boolean;
    slug?: string;
    endDate?: string;
}

export function useListenPredictionDeadline({ platform, endDate, disabled, slug }: Options) {
    const fetchedRef = useRef(false);

    useEffect(() => {
        if (disabled || !endDate || !slug) return;

        const deadline = new Date(endDate).getTime();
        if (Number.isNaN(deadline)) return;

        fetchedRef.current = false;

        const checkDate = () => {
            if (!fetchedRef.current && Date.now() >= deadline) {
                fetchedRef.current = true;
                queryClient.refetchQueries({
                    queryKey: [Source.Prediction, 'event', platform, slug],
                });
            }
        };

        checkDate();
        if (fetchedRef.current) return;

        const timer = setTimeout(checkDate, deadline - Date.now());
        document.addEventListener('visibilitychange', checkDate);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', checkDate);
        };
    }, [platform, endDate, disabled, slug]);
}
