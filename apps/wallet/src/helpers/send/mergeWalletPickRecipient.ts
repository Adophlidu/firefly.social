import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';

import type { RecipientItemProps } from '#/components/SendTransactionModal/RecipientItem.js';
import type { SelectWalletRow } from '#/helpers/send/buildSelectWalletRows.js';

/**
 * The recipient produced by picking a wallet in the Select Wallet sheet
 * (FW-8185): the social identity keeps its avatar and handle, the chosen
 * wallet supplies the address. The searched name-service name survives the
 * merge when the chosen wallet carries none (FW-8236) — but only when that
 * name resolved to the chosen wallet; a name bound to another address would
 * label the send with the wrong identity.
 */
export function mergeWalletPickRecipient(
    social: RecipientItemProps,
    row: SelectWalletRow,
    addressPrimary: boolean,
): RecipientItemProps {
    const keepsSearchedName =
        social.ensAddress !== undefined && isSameAddress(social.ensAddress, row.address) ? social.ens : undefined;
    return {
        ...social,
        address: row.address,
        ens: row.ens ?? keepsSearchedName,
        avatar: row.ens ? row.avatar : social.avatar,
        // Consumed above; the merged recipient carries no unresolved name.
        ensAddress: undefined,
        ...(addressPrimary ? { addressPrimary: true } : {}),
    };
}
