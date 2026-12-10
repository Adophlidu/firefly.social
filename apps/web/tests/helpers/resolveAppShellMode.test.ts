import { Agent } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveAppShellMode } from '#/helpers/resolveAppShellMode.js';

describe('resolveAppShellMode', () => {
    it('gives the in-app groups the frame with the expanded sidebar', () => {
        for (const group of ['(normal)', '(wide)', '(settings)', '(event)']) {
            expect(resolveAppShellMode([group, 'x'], Agent.Browser)).toEqual({ frame: true, sidebar: 'expanded' });
        }
    });

    it('collapses the sidebar and widens the frame for perpetuals', () => {
        expect(resolveAppShellMode(['(perps)', 'perps', '[market]'], Agent.Browser)).toEqual({
            frame: true,
            sidebar: 'compact',
            wide: true,
        });
    });

    it('keeps the frame without the sidebar for the internal whiteboard pages', () => {
        expect(resolveAppShellMode(['(whiteboard)', '(internal)', 'frame'], Agent.Browser)).toEqual({
            frame: true,
            sidebar: 'none',
        });
    });

    it('renders signup and the legal pages bare', () => {
        expect(resolveAppShellMode(['(whiteboard)', 'signup'], Agent.Browser)).toEqual({
            frame: false,
            sidebar: 'none',
        });
        expect(resolveAppShellMode(['(whiteboard)', '(legal)', 'privacy'], Agent.FireflyApp)).toEqual({
            frame: false,
            sidebar: 'none',
        });
    });

    it('drops the sidebar inside the Firefly app', () => {
        expect(resolveAppShellMode(['(normal)'], Agent.FireflyApp)).toEqual({ frame: true, sidebar: 'none' });
        expect(resolveAppShellMode(['(perps)'], Agent.FireflyApp)).toEqual({ frame: true, sidebar: 'none' });
    });

    it('drops the sidebar only for campaign pages inside a Farcaster frame', () => {
        expect(resolveAppShellMode(['(event)', 'events'], Agent.FarcasterFrame)).toEqual({
            frame: true,
            sidebar: 'none',
        });
        expect(resolveAppShellMode(['(normal)'], Agent.FarcasterFrame)).toEqual({ frame: true, sidebar: 'expanded' });
    });

    it('falls back to the default shell for the not-found boundary', () => {
        expect(resolveAppShellMode([], Agent.Browser)).toEqual({ frame: true, sidebar: 'expanded' });
        expect(resolveAppShellMode(['/_not-found'], Agent.Browser)).toEqual({ frame: true, sidebar: 'expanded' });
    });
});
