import { useCallback, useEffect, useState } from 'react';

interface UseCountdownOptions {
    countStart: number;
    countStop?: number;
    intervalMs?: number;
    isIncrement?: boolean;
}

interface CountdownControllers {
    startCountdown: () => void;
    stopCountdown: () => void;
    resetCountdown: () => void;
}

export function useCountdown({
    countStart,
    countStop = 0,
    intervalMs = 1000,
    isIncrement = false,
}: UseCountdownOptions): [number, CountdownControllers] {
    const [count, setCount] = useState(countStart);
    const [isRunning, setIsRunning] = useState(false);

    const startCountdown = useCallback(() => setIsRunning(true), []);
    const stopCountdown = useCallback(() => setIsRunning(false), []);
    const resetCountdown = useCallback(() => {
        setIsRunning(false);
        setCount(countStart);
    }, [countStart]);

    useEffect(() => {
        if (!isRunning) return;
        const id = setInterval(() => {
            setCount((current) => {
                if (current === countStop) return current;
                return isIncrement ? current + 1 : current - 1;
            });
        }, intervalMs);
        return () => clearInterval(id);
    }, [isRunning, intervalMs, countStop, isIncrement]);

    useEffect(() => {
        if (isRunning && count === countStop) setIsRunning(false);
    }, [count, countStop, isRunning]);

    return [count, { startCountdown, stopCountdown, resetCountdown }];
}
