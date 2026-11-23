import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCampaignHosts } from '#/app/hosts.js';

const PROD = 'https://api.firefly.land';
const DEV = 'https://api-dev.firefly.land';

function at(url: string) {
    const { hostname, search } = new URL(url);
    vi.stubGlobal('window', { location: { hostname, search } });
}

const hosts = createCampaignHosts({ standaloneHost: 'firefly-demo.firefly.social', vercelEnv: 'production' });

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('createCampaignHosts', () => {
    it('uses the prod API on firefly.social and the standalone domain', () => {
        at('https://firefly.social/demo-iframe');
        expect(hosts.getFireflyApiUrl()).toBe(PROD);
        at('https://firefly-demo.firefly.social/demo-iframe');
        expect(hosts.getFireflyApiUrl()).toBe(PROD);
        expect(hosts.getFireflyWebOrigin()).toBe('https://firefly.social');
    });

    it('uses the dev API and the staging origin anywhere else', () => {
        at('https://staging.firefly.social/demo-iframe');
        expect(hosts.getFireflyApiUrl()).toBe(DEV);
        expect(hosts.getFireflyWebOrigin()).toBe('https://staging.firefly.social');
    });

    it('honours ?api= on the standalone domain but never on firefly.social', () => {
        at('https://firefly-demo.firefly.social/demo-iframe?api=dev');
        expect(hosts.getFireflyApiUrl()).toBe(DEV);
        at('https://firefly.social/demo-iframe?api=dev');
        expect(hosts.getFireflyApiUrl()).toBe(PROD);
    });

    it('lets an explicit API URL win', () => {
        at('https://firefly.social/demo-iframe');
        const local = createCampaignHosts({ standaloneHost: 'x.firefly.social', apiUrl: 'http://localhost:9000' });
        expect(local.getFireflyApiUrl()).toBe('http://localhost:9000');
    });

    it('falls back to the Vercel environment during SSR', () => {
        expect(hosts.getFireflyApiUrl()).toBe(PROD);
        expect(createCampaignHosts({ standaloneHost: 'x', vercelEnv: 'preview' }).getFireflyApiUrl()).toBe(DEV);
    });
});
