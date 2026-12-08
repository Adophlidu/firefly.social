import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import { describe, expect, it } from 'vitest';

import { BRIDGE_FRAME_PERMISSIONS } from '#/constants/bridgeFrames.js';

describe('BRIDGE_FRAME_PERMISSIONS', () => {
    it('lets the chat frame open the composer for a post draft', () => {
        expect(BRIDGE_FRAME_PERMISSIONS.chat).toContain(IframeBridgeMethod.COMPOSE);
    });

    it('grants the chat frame exactly what its app sends, nothing that signs or follows', () => {
        expect(BRIDGE_FRAME_PERMISSIONS.chat).toEqual([
            IframeBridgeMethod.LOGIN,
            IframeBridgeMethod.COMPOSE,
            IframeBridgeMethod.ENQUEUE_MESSAGE,
            IframeBridgeMethod.OPEN_SIDEBAR,
            IframeBridgeMethod.CHAT_NOTIFICATION,
            IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER,
        ]);
    });

    it('lets campaign pages switch the site language', () => {
        expect(BRIDGE_FRAME_PERMISSIONS.activity).toContain(IframeBridgeMethod.CHANGE_LANGUAGE);
    });
});
