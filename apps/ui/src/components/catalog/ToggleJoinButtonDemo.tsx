'use client';

import { Source } from '@dimensiondev/enums';
import { ToggleJoinButton } from '@dimensiondev/ui/ToggleJoinButton';
import { useState } from 'react';

export function ToggleJoinButtonDemo() {
    const [joined, setJoined] = useState(false);
    return <ToggleJoinButton joined={joined} source={Source.Lens} onClick={() => setJoined((v) => !v)} />;
}
