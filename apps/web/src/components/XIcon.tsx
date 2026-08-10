'use client';

import { XIcon as GenericXIcon, type XIconProps } from '@dimensiondev/ui/XIcon';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

export function XIcon({ isDark, ...props }: XIconProps) {
    const isDarkMode = useIsDarkMode();
    return <GenericXIcon {...props} isDark={isDark ?? isDarkMode} />;
}
