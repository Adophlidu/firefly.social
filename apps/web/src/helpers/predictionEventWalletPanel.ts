/**
 * Prediction market detail pages auto-open Firefly Wallet to the current market's trade view on
 * wide desktop screens (`>= 1280px`). An auto-opened drawer should not follow the user onto
 * unrelated routes, so the page marks it here and `FireflyWallet` closes a marked drawer when
 * navigating away from prediction market detail paths.
 */
let openedByPredictionDetail = false;

export function markWalletOpenedByPredictionDetail(opened: boolean) {
    openedByPredictionDetail = opened;
}

/** Whether a prediction detail page auto-opened the drawer; reading it clears the mark. */
export function takeWalletOpenedByPredictionDetail() {
    const opened = openedByPredictionDetail;
    openedByPredictionDetail = false;
    return opened;
}
