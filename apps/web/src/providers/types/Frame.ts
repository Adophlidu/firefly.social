// `Additional` / `Provider` are the app-local names for the signature-packet
// contract now owned by @dimensiondev/miniapps; kept as aliases so the Lens /
// Neynar frame providers that `implements Provider<…>` don't churn.
export type {
    SignaturePacketExtras as Additional,
    SignaturePacketProvider as Provider,
} from '@dimensiondev/miniapps/types';
