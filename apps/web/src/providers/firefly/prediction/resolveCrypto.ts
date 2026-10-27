import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

import { PredictionCrypto } from '#/constants/bets.js';

export const resolveChainLinkCrypto = createLookupTableResolver<PredictionCrypto, string>(
    {
        [PredictionCrypto.Bitcoin]: 'btc',
        [PredictionCrypto.Ethereum]: 'eth',
        [PredictionCrypto.Solana]: 'sol',
        [PredictionCrypto.XRP]: 'xrp',
        [PredictionCrypto.Dogecoin]: 'doge',
        [PredictionCrypto.Hype]: 'hype',
        [PredictionCrypto.BNB]: 'bnb',
        [PredictionCrypto.Zcash]: 'zec',
    },
    (crypto) => {
        throw new UnreachableError('crypto', crypto);
    },
);

export const resolveBinanceCrypto = createLookupTableResolver<PredictionCrypto, string>(
    {
        [PredictionCrypto.Bitcoin]: 'BTC',
        [PredictionCrypto.Ethereum]: 'ETH',
        [PredictionCrypto.Solana]: 'SOL',
        [PredictionCrypto.XRP]: 'XRP',
        [PredictionCrypto.Dogecoin]: 'DOGE',
        [PredictionCrypto.Hype]: 'HYPE',
        [PredictionCrypto.BNB]: 'BNB',
        [PredictionCrypto.Zcash]: 'ZEC',
    },
    (crypto) => {
        throw new UnreachableError('crypto', crypto);
    },
);
