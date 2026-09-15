// @vitest-environment jsdom

import { cleanup, render, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createTestIdComponent } from '@tests/fixtures/components.js';

const { writeHomeSessionHint } = vi.hoisted(() => ({
    writeHomeSessionHint: vi.fn(),
}));

vi.mock('#/components/NotLoginFallback.js', () => ({
    NotLoginFallback: createTestIdComponent('not-login'),
}));
vi.mock('#/helpers/homeSessionHint.js', () => ({ writeHomeSessionHint }));

import { HomeSessionRecovery } from '#/components/HomeSessionRecovery.js';

describe('HomeSessionRecovery', () => {
    beforeEach(() => {
        writeHomeSessionHint.mockClear();
    });

    afterEach(cleanup);

    test('writes the final signed-out hint and stays on the page with the login fallback', async () => {
        const view = render(createElement(HomeSessionRecovery));

        expect(view.queryByTestId('not-login')).not.toBeNull();
        await waitFor(() => expect(writeHomeSessionHint).toHaveBeenCalledWith('0'));
    });
});
