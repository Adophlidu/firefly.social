import { atom } from 'jotai';

import { getFireflyRootUrl } from '#/helpers/getFireflyRootUrl.js';
import { PrivyWalletApi } from '#/providers/firefly/privyWallet.js';
import { fireflySessionTokenAtom } from '#/store/fireflySession.js';
import { store } from '#/store/index.js';

const privyWalletApiAtom = atom((get) => {
    const token = get(fireflySessionTokenAtom);

    return new PrivyWalletApi({
        baseURL: getFireflyRootUrl(),
        headers: token
            ? {
                  Authorization: `Bearer ${token}`,
              }
            : undefined,
    });
});

export function getPrivyWalletApi() {
    return store.get(privyWalletApiAtom);
}
