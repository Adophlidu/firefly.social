import { Source } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { isSameEthereumAddress, isSameSolanaAddress } from '@dimensiondev/web3/utils/isSameAddress';

export function isSameFireflyIdentity(identity?: FireflyIdentity, otherIdentity?: FireflyIdentity) {
    if (!identity || !otherIdentity) return false;

    if (identity.source === Source.Wallet || otherIdentity.source === Source.Wallet) {
        return (
            isSameEthereumAddress(identity.id, otherIdentity.id) ||
            isSameSolanaAddress(identity.id, otherIdentity.id, false)
        );
    }

    if (identity.source !== otherIdentity.source) return false;
    // a Lens custom-namespace account is identified by address, in any letter case
    if (identity.source === Source.Lens && isSameEthereumAddress(identity.id, otherIdentity.id)) return true;
    return identity.id === otherIdentity.id;
}
