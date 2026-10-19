export interface PolymarketAccount {
    address: string;
    proxyAddress: string;
}

/** GET /v1/polymarket/wallet/balance — cash + position split of the Predict wallet. */
export interface PolymarketWalletBalance {
    wallet: string;
    /** Cash + position market value. */
    balance: number;
    /** On-chain USDC available to trade — the signup eligibility number. */
    cash_balance: number;
    position_balance: number;
}
