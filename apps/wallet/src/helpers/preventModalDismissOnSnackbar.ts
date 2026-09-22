interface DismissibleLayerEvent {
    target: EventTarget | null;
    preventDefault: () => void;
}

function isSnackbarInteractionTarget(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('[data-snackbar-container]') !== null;
}

/** Keep snackbars clickable without closing the Radix Dialog / Vaul Drawer underneath. */
export function preventModalDismissOnSnackbar(event: DismissibleLayerEvent): void {
    if (isSnackbarInteractionTarget(event.target)) {
        event.preventDefault();
    }
}
