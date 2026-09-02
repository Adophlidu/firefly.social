import { SingletonModal } from '@dimensiondev/singleton-modal/SingletonModal';

import type { ComposeModalCloseProps, ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';

export enum CloseAction {
    Saved = 'saved',
    Discard = 'discard',
    None = 'none',
}

export const ComposeModalRef = new SingletonModal<ComposeModalOpenProps, ComposeModalCloseProps>();
