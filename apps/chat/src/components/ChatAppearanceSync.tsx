'use client';

import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import { memo, useLayoutEffect } from 'react';

import { applyChatAppearance } from '#/lib/chatAppearance.js';

/** Keeps `<html>` on the appearance attributes after hydration and after a settings write. */
export const ChatAppearanceSync = memo(function ChatAppearanceSync() {
    const preferences = useChatPreferences();

    useLayoutEffect(() => {
        applyChatAppearance(preferences, document.documentElement);
    }, [preferences]);

    return null;
});
