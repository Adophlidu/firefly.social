import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchWithSession: vi.fn(),
    formatFireflyConnections: vi.fn((response) => response),
}));

vi.mock('#/helpers/formatFireflyConnections.js', () => ({
    formatFireflyConnections: mocks.formatFireflyConnections,
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetchWithSession: mocks.fetchWithSession },
}));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.firefly.land' } }));

import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';

beforeEach(() => {
    vi.clearAllMocks();
});

test('forwards the caller AbortSignal to the authenticated request', async () => {
    const controller = new AbortController();
    const response = { account: [] };
    mocks.fetchWithSession.mockResolvedValue(response);

    await expect(getAllConnections(controller.signal)).resolves.toBe(response);

    expect(mocks.fetchWithSession).toHaveBeenCalledWith('https://api.firefly.land/v2/accountConnection', {
        signal: controller.signal,
    });
});
