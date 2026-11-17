'use client';

import { createContext, type RefObject } from 'react';

/**
 * Set by the `ModalTitle` inside a `Modal` to the action of its visible close or back button.
 * Escape runs it, so a modal without either button (an alert) ignores Escape.
 */
export const ModalEscapeContext = createContext<RefObject<(() => void) | null> | null>(null);
