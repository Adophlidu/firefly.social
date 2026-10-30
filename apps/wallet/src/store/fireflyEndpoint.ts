import { atom } from 'jotai';

import { getFireflyRootUrl } from '#/helpers/getFireflyRootUrl.js';
import { FireflyEndpoint } from '#/providers/firefly/endpoint.js';
import { fireflySessionTokenAtom } from '#/store/fireflySession.js';
import { store } from '#/store/index.js';

const fireflyEndpointAtom = atom((get) => {
    const token = get(fireflySessionTokenAtom);
    if (token) {
        return new FireflyEndpoint({
            baseURL: getFireflyRootUrl(),
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
    }
    return new FireflyEndpoint({
        baseURL: getFireflyRootUrl(),
    });
});

export function getFireflyEndpoint() {
    return store.get(fireflyEndpointAtom);
}
