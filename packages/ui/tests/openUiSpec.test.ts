import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { fireflyOpenUiLibrary } from '#/openui/library.js';

const SPEC_FILE = fileURLToPath(new URL('../../ai-client-tools/openui/spec.json', import.meta.url));

/**
 * The agent backend builds its OpenUI system prompt from this file, so it has
 * to describe the components the client renders. After changing the library,
 * regenerate it with `UPDATE_OPENUI_SPEC=1 pnpm --filter @dimensiondev/ui test openUiSpec`
 * and copy it to the agent repo.
 */
describe('OpenUI library spec', () => {
    it('matches the spec file the agent backend reads', () => {
        const spec = `${JSON.stringify(fireflyOpenUiLibrary.toSpec(), null, 4)}\n`;
        if (process.env.UPDATE_OPENUI_SPEC) writeFileSync(SPEC_FILE, spec);
        expect(readFileSync(SPEC_FILE, 'utf8')).toBe(spec);
    });
});
