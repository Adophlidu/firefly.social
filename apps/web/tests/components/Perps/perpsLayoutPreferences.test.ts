import { describe, expect, it } from 'vitest';

import { readPerpsLayoutPreferences, writePerpsLayoutPreferences } from '#/components/Perps/perpsLayoutPreferences.js';

function createStorage(initial?: string) {
    let value = initial ?? null;
    return {
        getItem: () => value,
        setItem: (_: string, next: string) => {
            value = next;
        },
    };
}

describe('perpsLayoutPreferences', () => {
    it('returns no preferences for an empty or broken store', () => {
        expect(readPerpsLayoutPreferences(createStorage())).toEqual({});
        expect(readPerpsLayoutPreferences(createStorage('{'))).toEqual({});
        expect(readPerpsLayoutPreferences(createStorage('"text"'))).toEqual({});
    });

    it('merges a patch into what was saved', () => {
        const storage = createStorage();
        writePerpsLayoutPreferences({ orderBookOpen: true, infoTab: 'trades' }, storage);
        writePerpsLayoutPreferences({ infoPanelOpen: false }, storage);
        expect(readPerpsLayoutPreferences(storage)).toEqual({
            infoPanelOpen: false,
            infoTab: 'trades',
            orderBookOpen: true,
            orderPanelClosed: undefined,
        });
    });

    it('drops values of the wrong type or an unknown tab', () => {
        const storage = createStorage(JSON.stringify({ infoPanelOpen: 'yes', infoTab: 'charts', orderBookOpen: 1 }));
        expect(readPerpsLayoutPreferences(storage)).toEqual({
            infoPanelOpen: undefined,
            infoTab: undefined,
            orderBookOpen: undefined,
            orderPanelClosed: undefined,
        });
    });
});
