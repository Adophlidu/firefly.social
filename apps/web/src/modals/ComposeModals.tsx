'use client';

import { ComposeModal } from '#/modals/ComposeModal/ComposeModal.js';
import { ComposeModalRef } from '#/modals/ComposeModal/refs.js';

/**
 * The deferred compose host: its own chunk, mounted on the first open of the
 * composer (see `activateComposeModal` and the gate in
 * `controllers/dispatchModalEvent.ts`). Kept apart from `AppModals` so the
 * sidebar "Post" button only loads the editor, not the red packet / token
 * selector / frame viewer stacks that cluster drags in.
 */
export function ComposeModals() {
    return <ComposeModal ref={ComposeModalRef.register} />;
}
