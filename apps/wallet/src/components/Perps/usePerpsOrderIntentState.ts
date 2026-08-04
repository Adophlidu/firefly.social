import { useEffect, useState } from 'react';

interface Options {
    direction: 'buy' | 'sell';
    initialLimitPrice?: string;
    orderType?: 'market' | 'limit';
    requestId?: string;
}

export function usePerpsOrderIntentState({
    direction: initialDirection,
    initialLimitPrice,
    orderType: initialOrderType = 'market',
    requestId,
}: Options) {
    const [direction, setDirection] = useState(initialDirection);
    const [orderType, setOrderType] = useState(initialOrderType);
    const [limitPrice, setLimitPrice] = useState(initialLimitPrice ?? '');

    useEffect(() => {
        setDirection(initialDirection);
        setOrderType(initialOrderType);
        setLimitPrice(initialLimitPrice ?? '');
    }, [initialDirection, initialLimitPrice, initialOrderType, requestId]);

    return { direction, limitPrice, orderType, setDirection, setLimitPrice, setOrderType };
}
