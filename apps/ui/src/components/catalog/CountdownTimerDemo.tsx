'use client';

import { CountdownTimer } from '@dimensiondev/ui/CountdownTimer';
import { useState } from 'react';

export function CountdownTimerDemo() {
    const [endTime] = useState(() => Date.now() + 65_000);
    return <CountdownTimer endTime={endTime} />;
}
