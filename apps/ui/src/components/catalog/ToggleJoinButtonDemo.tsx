'use client';

import { ToggleJoinButton } from '@dimensiondev/ui/ToggleJoinButton';
import { useState } from 'react';

export function ToggleJoinButtonDemo() {
    const [joined, setJoined] = useState(false);
    return (
        <ToggleJoinButton
            joined={joined}
            joinLabel="Join"
            joinedLabel="Joined"
            leaveLabel="Leave"
            pendingLabel="Pending"
            onClick={() => setJoined((v) => !v)}
        />
    );
}
