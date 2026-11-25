/** Chain tiles from `@dimensiondev/ui/SquareChainIcon`, keyed the way starter prompts name them. */
export const STARTER_PROMPT_CHAIN_IDS = {
    ethereum: 1,
    optimism: 10,
    bsc: 56,
    base: 8453,
    arbitrum: 42161,
    /** `solana.id` in `@dimensiondev/web3`, the id SquareChainIcon draws. */
    solana: 101,
} as const;

export const STARTER_PROMPT_BRANDS = ['polymarket', 'opinion', 'farcaster', 'x', 'hyperliquid', 'football'] as const;

export type StarterPromptBrand = (typeof STARTER_PROMPT_BRANDS)[number];

/**
 * Firefly glyphs. The first block is the keys the starter-prompt API already sends;
 * the rest are the more specific keys on the built-in list.
 */
export const STARTER_PROMPT_GLYPHS = [
    'market',
    'token',
    'wallet',
    'prediction',
    'trader',
    'social',
    'news',
    'build',
    'defi',
    'chain',
    'stablecoin',
    'yield',
    'volume',
    'security',
    'project',
    'investor',
    'perps',
    'transaction',
    'siren',
    'trending',
    'chart',
    'cash',
    'swap',
    'order-book',
    'scale',
    'brain',
    'book',
    'flag',
    'lock',
] as const;

export type StarterPromptGlyph = (typeof STARTER_PROMPT_GLYPHS)[number];

const KNOWN_STARTER_PROMPT_ICONS = new Set<string>([
    ...Object.keys(STARTER_PROMPT_CHAIN_IDS),
    ...STARTER_PROMPT_BRANDS,
    ...STARTER_PROMPT_GLYPHS,
]);

export function isStarterPromptIconName(icon: string): boolean {
    return KNOWN_STARTER_PROMPT_ICONS.has(icon);
}

export function isStarterPromptBrand(icon: string): icon is StarterPromptBrand {
    return (STARTER_PROMPT_BRANDS as readonly string[]).includes(icon);
}
