'use client';

import {
    ProfileSourceIcon as GenericProfileSourceIcon,
    type ProfileSourceIconProps,
} from '@dimensiondev/ui/ProfileSourceIcon';
import { memo } from 'react';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

export type { ProfileSourceIconProps };

export const ProfileSourceIcon = memo(function ProfileSourceIcon({ isDark, ...props }: ProfileSourceIconProps) {
    const isDarkMode = useIsDarkMode();
    return <GenericProfileSourceIcon {...props} isDark={isDark ?? isDarkMode} />;
});
