import type * as IframeBridge from '@dimensiondev/iframe-bridge';
import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    isHostAiQuotaInvalidateMessage,
    isHostAiQuotaMessage,
    isHostAttachArtifactMessage,
    isHostComposeMessage,
    isHostFocusComposerMessage,
    isHostFullscreenMessage,
    isHostOpenSessionMessage,
    isHostResetChatMessage,
    isHostSessionArchivedMessage,
    isHostSessionRenamedMessage,
    requestHostEnqueueMessage,
} from '#/lib/iframeBridge.js';

const { request } = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof IframeBridge>()),
    iframeBridgeProvider: { request },
}));

/** `isEmbedded` compares `window.self` with `window.top`; give it one or two distinct windows. */
function stubWindow(embedded: boolean) {
    const self = {};
    vi.stubGlobal('window', { self, top: embedded ? {} : self });
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('isHostAttachArtifactMessage', () => {
    it('accepts only the host attach message', () => {
        expect(isHostAttachArtifactMessage({ source: 'firefly-web', type: 'attach-artifact', artifact: {} })).toBe(
            true,
        );
        expect(isHostAttachArtifactMessage({ source: 'firefly-web', type: 'compose' })).toBe(false);
        expect(isHostAttachArtifactMessage({ source: 'other', type: 'attach-artifact' })).toBe(false);
        expect(isHostAttachArtifactMessage(null)).toBe(false);
    });
});

describe('requestHostEnqueueMessage', () => {
    it('asks the host to show the snackbar when embedded', () => {
        stubWindow(true);
        request.mockResolvedValue(undefined);

        requestHostEnqueueMessage('error', 'Sign in to continue.');

        expect(request).toHaveBeenCalledWith(IframeBridgeMethod.ENQUEUE_MESSAGE, {
            type: 'error',
            message: 'Sign in to continue.',
        });
    });

    it('forwards an open-link href when given', () => {
        stubWindow(true);
        request.mockResolvedValue(undefined);

        requestHostEnqueueMessage('success', 'Link copied to clipboard.', {
            href: 'https://firefly.social/chat/share/abc',
        });

        expect(request).toHaveBeenCalledWith(IframeBridgeMethod.ENQUEUE_MESSAGE, {
            type: 'success',
            message: 'Link copied to clipboard.',
            href: 'https://firefly.social/chat/share/abc',
        });
    });

    it('does nothing standalone, where the local SnackbarProvider shows it instead', () => {
        stubWindow(false);

        requestHostEnqueueMessage('info', 'Link copied to clipboard.');

        expect(request).not.toHaveBeenCalled();
    });
});

describe('isHostFocusComposerMessage', () => {
    it('accepts the host focus-composer payload', () => {
        expect(isHostFocusComposerMessage({ source: 'firefly-web', type: 'focus-composer' })).toBe(true);
    });

    it('rejects unrelated messages', () => {
        expect(isHostFocusComposerMessage(null)).toBe(false);
        expect(isHostFocusComposerMessage({ source: 'firefly-chat', type: 'new-chat' })).toBe(false);
        expect(isHostFocusComposerMessage({ source: 'firefly-web', type: 'session' })).toBe(false);
    });
});

describe('isHostResetChatMessage', () => {
    it('accepts the host reset-chat payload', () => {
        expect(isHostResetChatMessage({ source: 'firefly-web', type: 'reset-chat' })).toBe(true);
    });

    it('rejects unrelated messages', () => {
        expect(isHostResetChatMessage(null)).toBe(false);
        expect(isHostResetChatMessage({ source: 'firefly-chat', type: 'new-chat' })).toBe(false);
        expect(isHostResetChatMessage({ source: 'firefly-web', type: 'focus-composer' })).toBe(false);
    });
});

describe('isHostSessionRenamedMessage', () => {
    it('accepts a rename with a session id and title', () => {
        expect(
            isHostSessionRenamedMessage({
                source: 'firefly-web',
                type: 'session-renamed',
                sessionId: 's1',
                title: 'New title',
            }),
        ).toBe(true);
    });

    it('rejects a message without a title or from another source', () => {
        expect(isHostSessionRenamedMessage({ source: 'firefly-web', type: 'session-renamed', sessionId: 's1' })).toBe(
            false,
        );
        expect(
            isHostSessionRenamedMessage({ source: 'other', type: 'session-renamed', sessionId: 's1', title: 'x' }),
        ).toBe(false);
    });
});

describe('isHostSessionArchivedMessage', () => {
    it('accepts the host session-archived payload', () => {
        expect(isHostSessionArchivedMessage({ source: 'firefly-web', type: 'session-archived', sessionId: 's1' })).toBe(
            true,
        );
    });

    it('rejects unrelated messages', () => {
        expect(isHostSessionArchivedMessage(null)).toBe(false);
        expect(isHostSessionArchivedMessage({ source: 'firefly-web', type: 'focus-composer' })).toBe(false);
        expect(isHostSessionArchivedMessage({ source: 'firefly-web', type: 'session-archived' })).toBe(false);
        expect(
            isHostSessionArchivedMessage({ source: 'firefly-chat', type: 'session-archived', sessionId: 's1' }),
        ).toBe(false);
    });
});

describe('isHostFullscreenMessage', () => {
    it('accepts the host fullscreen payload', () => {
        expect(isHostFullscreenMessage({ source: 'firefly-web', type: 'fullscreen', enabled: true })).toBe(true);
        expect(isHostFullscreenMessage({ source: 'firefly-web', type: 'fullscreen', enabled: false })).toBe(true);
    });

    it('rejects unrelated or malformed messages', () => {
        expect(isHostFullscreenMessage(null)).toBe(false);
        expect(isHostFullscreenMessage({ source: 'firefly-chat', type: 'fullscreen', enabled: true })).toBe(false);
        expect(isHostFullscreenMessage({ source: 'firefly-web', type: 'incognito', enabled: true })).toBe(false);
        expect(isHostFullscreenMessage({ source: 'firefly-web', type: 'fullscreen', enabled: 'yes' })).toBe(false);
    });
});

describe('isHostOpenSessionMessage', () => {
    it('accepts the host open-session payload', () => {
        expect(isHostOpenSessionMessage({ source: 'firefly-web', type: 'open-session', sessionId: 'abc' })).toBe(true);
    });

    it('rejects unrelated or malformed messages', () => {
        expect(isHostOpenSessionMessage({ source: 'firefly-chat', type: 'open-session', sessionId: 'abc' })).toBe(
            false,
        );
        expect(isHostOpenSessionMessage({ source: 'firefly-web', type: 'open-session', sessionId: '' })).toBe(false);
        expect(isHostOpenSessionMessage({ source: 'firefly-web', type: 'open-session', sessionId: '../x' })).toBe(
            false,
        );
        expect(isHostOpenSessionMessage({ source: 'firefly-web', type: 'open-session', sessionId: 1 })).toBe(false);
    });
});

describe('isHostComposeMessage', () => {
    it('accepts the host compose payload', () => {
        expect(isHostComposeMessage({ source: 'firefly-web', type: 'compose', tool: {} })).toBe(true);
        expect(
            isHostComposeMessage({ source: 'firefly-web', type: 'compose', tool: {}, prompt: 'hi', autoSend: true }),
        ).toBe(true);
    });

    it('rejects unrelated or malformed messages', () => {
        expect(isHostComposeMessage(null)).toBe(false);
        expect(isHostComposeMessage({ source: 'firefly-chat', type: 'compose', tool: {} })).toBe(false);
        expect(isHostComposeMessage({ source: 'firefly-web', type: 'compose', prompt: 1 })).toBe(false);
        expect(isHostComposeMessage({ source: 'firefly-web', type: 'compose', autoSend: 'yes' })).toBe(false);
    });
});

describe('isHostAiQuotaMessage', () => {
    it('accepts the host quota payload', () => {
        expect(isHostAiQuotaMessage({ source: 'firefly-web', type: 'ai-quota', limitReached: true })).toBe(true);
        expect(
            isHostAiQuotaMessage({ source: 'firefly-web', type: 'ai-quota', limitReached: false, usedPercent: 80 }),
        ).toBe(true);
    });

    it('rejects unrelated or malformed messages', () => {
        expect(isHostAiQuotaMessage(null)).toBe(false);
        expect(isHostAiQuotaMessage({ source: 'firefly-chat', type: 'ai-quota', limitReached: true })).toBe(false);
        expect(isHostAiQuotaMessage({ source: 'firefly-web', type: 'ai-quota' })).toBe(false);
        expect(
            isHostAiQuotaMessage({ source: 'firefly-web', type: 'ai-quota', limitReached: false, usedPercent: '80' }),
        ).toBe(false);
    });
});

describe('isHostAiQuotaInvalidateMessage', () => {
    it('accepts the host invalidate ping', () => {
        expect(isHostAiQuotaInvalidateMessage({ source: 'firefly-web', type: 'ai-quota-invalidate' })).toBe(true);
        expect(isHostAiQuotaInvalidateMessage({ source: 'firefly-chat', type: 'ai-quota-invalidate' })).toBe(false);
        expect(isHostAiQuotaInvalidateMessage({ source: 'firefly-web', type: 'ai-quota' })).toBe(false);
    });
});
