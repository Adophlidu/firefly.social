import { queryClient } from '#/configs/queryClient.js';
import { queryMyPrivyWallets } from '#/helpers/queryMyPrivyWallets.js';

export async function getPrivyEvmAddress(): Promise<string | null> {
    const { evm } = await queryClient.ensureQueryData(queryMyPrivyWallets);
    return evm;
}
