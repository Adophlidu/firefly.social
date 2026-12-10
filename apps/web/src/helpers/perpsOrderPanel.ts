/**
 * The perps terminal opens the order panel (the Firefly Wallet drawer) by itself on wide screens.
 * A drawer nobody clicked open must not follow the trader to the next page, so the terminal marks
 * it here and the wallet closes a marked drawer when the route leaves perps. Module state: the
 * terminal's pages come and go with every market switch, while the wallet stays mounted.
 */
let openedByTerminal = false;

export function markOrderPanelOpenedByTerminal(opened: boolean) {
    openedByTerminal = opened;
}

/** Whether the terminal opened the drawer; reading it clears the mark. */
export function takeOrderPanelOpenedByTerminal() {
    const opened = openedByTerminal;
    openedByTerminal = false;
    return opened;
}
