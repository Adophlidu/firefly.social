import { BigNumber } from 'bignumber.js';

interface TradingHistoryFinancialsInput {
    px: string;
    sz: string;
    dir: string;
    closedPnl: string;
    fee: string;
}

export function buildTradingHistoryFinancials(fill: TradingHistoryFinancialsInput) {
    const tradeValue = new BigNumber(fill.px).multipliedBy(fill.sz);
    const fee = new BigNumber(fill.fee || '0');
    const isClosingFill = fill.dir === 'Close Long' || fill.dir === 'Close Short';
    const closedPnl = isClosingFill ? new BigNumber(fill.closedPnl || '0') : null;
    const closedPnlPercent =
        closedPnl === null || tradeValue.isZero() ? null : closedPnl.dividedBy(tradeValue).multipliedBy(100);

    return { tradeValue, fee, closedPnl, closedPnlPercent };
}
