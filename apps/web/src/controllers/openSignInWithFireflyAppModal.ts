import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';

export function openSignInWithFireflyAppModal() {
    dispatchModalEvent('sign-in-with-firefly-app-modal', 'open', undefined);
}

export function openAndWaitForCloseSignInWithFireflyAppModal() {
    return openAndWaitForCloseModalEvent('sign-in-with-firefly-app-modal', undefined);
}
