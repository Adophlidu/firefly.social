'use client';

import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { ToggleButton } from '@dimensiondev/ui/ToggleButton';
import { useState } from 'react';

export function ToggleButtonDemo({ tone, variant = 'text' }: { tone: 'main' | 'danger'; variant?: 'text' | 'icon' }) {
    const [active, setActive] = useState(false);
    const onClick = () => setActive((v) => !v);

    if (variant === 'icon') {
        return (
            <ToggleButton active={active} tone={tone} variant="icon" aria-label="Mute" onClick={onClick}>
                <VolumeOffIcon className="size-4 shrink-0" />
            </ToggleButton>
        );
    }
    if (tone === 'danger') {
        return (
            <ToggleButton active={active} tone="danger" hoverLabel="Unmute" onClick={onClick}>
                {active ? 'Muted' : 'Mute'}
            </ToggleButton>
        );
    }
    return (
        <ToggleButton active={active} hoverLabel="Unfollow" onClick={onClick}>
            {active ? 'Following' : 'Follow'}
        </ToggleButton>
    );
}
