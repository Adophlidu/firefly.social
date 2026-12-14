import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { polygon } from 'viem/chains';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import type { CheckFreeGasEligibilityParams } from '#/helpers/freeGas/checkFreeGasEligibility.js';
import type { CardsTransferToken } from '#/helpers/transfer/cardsTransfer.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

/**
 * The free-gas check a Tokens → `to` deposit of this token runs into, mirroring the direct branches
 * of `useAddFunds`, `useDepositToHyperliquid` and `useCardsDeposit` (a plain transfer of `cardsToken`,
 * the Renaiss USDT). Swap/bridge routes return null: their tx targets a router and carries swap fees,
 * so they never claim "No execution fee".
 */
export function resolveTransferFreeGasCheck(
    to: PortfolioAccount | null,
    chainId: number | undefined,
    tokenAddress: string | undefined,
    cardsToken?: CardsTransferToken | null,
): CheckFreeGasEligibilityParams | null {
    if (to === 'predictions' && chainId === polygon.id && isSameEthereumAddress(tokenAddress, P_USDC_POLYGON_ADDRESS)) {
        return { chainId, txType: FreeGasTxType.PolymarketDeposit, to: P_USDC_POLYGON_ADDRESS };
    }
    if (to === 'perps' && chainId === ARBITRUM_CHAIN_ID && isSameEthereumAddress(tokenAddress, ARBITRUM_USDC_ADDRESS)) {
        return { chainId, txType: FreeGasTxType.TokenTransfer, to: ARBITRUM_USDC_ADDRESS };
    }
    if (
        to === 'cards' &&
        cardsToken &&
        chainId === cardsToken.chainId &&
        isSameEthereumAddress(tokenAddress, cardsToken.address)
    ) {
        return { chainId, txType: FreeGasTxType.TokenTransfer, to: cardsToken.address };
    }
    return null;
}
