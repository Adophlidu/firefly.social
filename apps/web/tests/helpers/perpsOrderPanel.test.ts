import { describe, expect, it } from 'vitest';

import { markOrderPanelOpenedByTerminal, takeOrderPanelOpenedByTerminal } from '#/helpers/perpsOrderPanel.js';

describe('perpsOrderPanel', () => {
    it('reports a drawer the terminal opened once', () => {
        expect(takeOrderPanelOpenedByTerminal()).toBe(false);
        markOrderPanelOpenedByTerminal(true);
        expect(takeOrderPanelOpenedByTerminal()).toBe(true);
        expect(takeOrderPanelOpenedByTerminal()).toBe(false);
    });

    it('forgets the mark when the trader closes the drawer', () => {
        markOrderPanelOpenedByTerminal(true);
        markOrderPanelOpenedByTerminal(false);
        expect(takeOrderPanelOpenedByTerminal()).toBe(false);
    });
});
