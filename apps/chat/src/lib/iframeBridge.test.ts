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
    isHostPageContextMessage,
    isHostResetChatMessage,
    isHostSessionArchivedMessage,
    isHostSessionRenamedMessage,
    parseHostPageContext,
    requestHostEnqueueMessage,
    requestHostOpenComposer,
    requestHostPageContext,
    requestHostPagePromptSelected,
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

describe('requestHostOpenComposer', () => {
    it('asks the host to open its composer with the text, without waiting for the post', () => {
        stubWindow(true);

        requestHostOpenComposer('gm\n\nshipping today');

        expect(request).toHaveBeenCalledWith(
            IframeBridgeMethod.COMPOSE,
            { text: 'gm\n\nshipping today' },
            { awaitResponse: false },
        );
    });

    it('does nothing standalone, where there is no host composer', () => {
        stubWindow(false);

        requestHostOpenComposer('gm');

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

const PROFILE_TOOL = {
    name: '@firefly/social-profile',
    payload: { source: 'farcaster', id: '3', displayName: 'Dan', handle: 'dwr' },
};

const PAGE_CONTEXT = {
    kind: 'profile',
    heading: 'Ask about this profile',
    tool: PROFILE_TOOL,
    prompts: ['Who is this?', 'What do they post about?', 'Are they active?'],
};

describe('isHostPageContextMessage', () => {
    it('accepts only the host page-context message', () => {
        expect(isHostPageContextMessage({ source: 'firefly-web', type: 'page-context', context: null })).toBe(true);
        expect(isHostPageContextMessage({ source: 'firefly-chat', type: 'page-context' })).toBe(false);
        expect(isHostPageContextMessage({ source: 'firefly-web', type: 'compose' })).toBe(false);
        expect(isHostPageContextMessage('page-context')).toBe(false);
        expect(isHostPageContextMessage(null)).toBe(false);
    });
});

describe('parseHostPageContext', () => {
    it('keeps a well-formed context with its validated card', () => {
        const context = parseHostPageContext(PAGE_CONTEXT);
        expect(context).toMatchObject({
            kind: 'profile',
            heading: 'Ask about this profile',
            prompts: PAGE_CONTEXT.prompts,
        });
        expect(context?.card?.name).toBe('@firefly/social-profile');
    });

    it('keeps a context that needs no card', () => {
        const { tool: _tool, ...withoutCard } = PAGE_CONTEXT;
        expect(parseHostPageContext(withoutCard)).toMatchObject({ kind: 'profile', card: null });
    });

    it('treats a missing context as none', () => {
        expect(parseHostPageContext(null)).toBeNull();
        expect(parseHostPageContext(undefined)).toBeNull();
        expect(parseHostPageContext('profile')).toBeNull();
    });

    it('rejects a context with an unusable card', () => {
        expect(parseHostPageContext({ ...PAGE_CONTEXT, tool: null })).toBeNull();
        expect(parseHostPageContext({ ...PAGE_CONTEXT, tool: { name: '@firefly/unknown', payload: {} } })).toBeNull();
        expect(parseHostPageContext({ ...PAGE_CONTEXT, tool: { name: PROFILE_TOOL.name, payload: [] } })).toBeNull();
    });

    it('rejects malformed text fields', () => {
        expect(parseHostPageContext({ ...PAGE_CONTEXT, kind: '' })).toBeNull();
        expect(parseHostPageContext({ ...PAGE_CONTEXT, heading: '  ' })).toBeNull();
        expect(parseHostPageContext({ ...PAGE_CONTEXT, heading: 1 })).toBeNull();
    });

    it('drops unusable prompts, trims, and caps the list', () => {
        expect(parseHostPageContext({ ...PAGE_CONTEXT, prompts: [' A ', '', 2, null, '   ', 'B'] })?.prompts).toEqual([
            'A',
            'B',
        ]);
        expect(
            parseHostPageContext({ ...PAGE_CONTEXT, prompts: Array.from({ length: 10 }, (_, index) => `Q${index}`) })
                ?.prompts,
        ).toHaveLength(6);
    });

    it('treats a context without a usable prompt as none', () => {
        expect(parseHostPageContext({ ...PAGE_CONTEXT, prompts: ['A', ' A', 'B'] })?.prompts).toEqual(['A', 'B']);
        expect(parseHostPageContext({ ...PAGE_CONTEXT, prompts: [] })).toBeNull();
        expect(parseHostPageContext({ ...PAGE_CONTEXT, prompts: ['', 3] })).toBeNull();
        expect(parseHostPageContext({ ...PAGE_CONTEXT, prompts: 'Who is this?' })).toBeNull();
    });
});

describe('page context requests', () => {
    function stubEmbeddedWindow() {
        const postMessage = vi.fn();
        const self = {};
        vi.stubGlobal('window', {
            self,
            top: {},
            parent: { postMessage },
            location: { origin: 'https://firefly.social' },
        });
        return postMessage;
    }

    it('asks the host for its page context and reports a picked question', () => {
        const postMessage = stubEmbeddedWindow();

        requestHostPageContext();
        requestHostPagePromptSelected(2);

        expect(postMessage).toHaveBeenNthCalledWith(
            1,
            { source: 'firefly-chat', type: 'request-page-context' },
            'https://firefly.social',
        );
        expect(postMessage).toHaveBeenNthCalledWith(
            2,
            { source: 'firefly-chat', type: 'page-prompt-selected', index: 2 },
            'https://firefly.social',
        );
    });

    it('stays silent outside an iframe', () => {
        const self = { parent: { postMessage: vi.fn() } };
        vi.stubGlobal('window', { self, top: self, parent: self.parent });

        requestHostPageContext();
        requestHostPagePromptSelected(0);

        expect(self.parent.postMessage).not.toHaveBeenCalled();
    });
});
