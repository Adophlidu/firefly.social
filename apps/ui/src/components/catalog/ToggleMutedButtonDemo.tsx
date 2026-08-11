'use client';

import { ToggleMutedButton } from '@dimensiondev/ui/ToggleMutedButton';
import { useState } from 'react';

export function ToggleMutedButtonDemo() {
    const [isMuted, setIsMuted] = useState(false);
    return (
        <ToggleMutedButton
            isMuted={isMuted}
            loading={false}
            muteLabel="Mute"
            mutingLabel="Muting..."
            unmuteLabel="Unmute"
            unmutingLabel="Unmuting..."
            mutedLabel="Muted"
            onClick={() => setIsMuted((v) => !v)}
        />
    );
}
