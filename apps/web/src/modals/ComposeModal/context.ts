import { createContext, useContext } from 'react';

import { closeComposeModal } from '#/controllers/openComposeModal.js';
import type { ComposeModalCloseProps } from '#/modals/ComposeModal/types.js';

interface ComposeModalContextValue {
    /** Where the composer is rendered: the compose modal or inline in a timeline. */
    variant: 'modal' | 'inline';
    onClose: () => void | Promise<unknown>;
    /** Called after a successful send. */
    onSent: (props?: ComposeModalCloseProps) => void;
    /** Inline only: false while the composer is out of focus, which folds the share and reply pills away. */
    expanded?: boolean;
}

export const ComposeModalContext = createContext<ComposeModalContextValue>({
    variant: 'modal',
    onClose: () => {},
    onSent: closeComposeModal,
});

// Why we need this context:
// TanStack Router optimizes context updates and might not trigger re-renders when
// function references in the context change (like onClose with updated closure variables).
// Using a standard React Context ensures that consumers always get the latest
// callback reference with the correct closure state (e.g. updated posts data).
export function useComposeModalContext() {
    return useContext(ComposeModalContext);
}
