'use client';

import {
    SocialSourceIcon as GenericSocialSourceIcon,
    type SocialSourceIconProps,
} from '@dimensiondev/ui/SocialSourceIcon';
import { memo } from 'react';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

export const SocialSourceIcon = memo(function SocialSourceIcon({ isDark, ...props }: SocialSourceIconProps) {
    const isDarkMode = useIsDarkMode();
    return <GenericSocialSourceIcon {...props} isDark={isDark ?? isDarkMode} />;
});
