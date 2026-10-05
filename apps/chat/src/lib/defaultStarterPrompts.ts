import { msg } from '@lingui/core/macro';

import type { StarterPromptDescriptor } from '#/lib/starterPrompts.js';

/** Built-in starter prompts, used until the agent backend serves its own list. */
export const DEFAULT_STARTER_PROMPTS: readonly StarterPromptDescriptor[] = [
    {
        id: 'market-brief',
        icon: 'market',
        title: msg`Get today's crypto market brief`,
        description: msg`BTC, ETH and the biggest movers of the last 24 hours.`,
        prompt: msg`Give me a brief of today's crypto market: how BTC and ETH are moving, and the biggest gainers and losers of the last 24 hours.`,
    },
    {
        id: 'token-research',
        icon: 'token',
        title: msg`Research a token`,
        description: msg`Price, chart, fundamentals and the latest news on SOL.`,
        prompt: msg`Research SOL for me: current price, a 7-day price chart, fundamentals, and the latest news.`,
    },
    {
        id: 'wallet-analysis',
        icon: 'wallet',
        title: msg`Analyze a wallet`,
        description: msg`See what vitalik.eth holds and has been doing onchain.`,
        prompt: msg`Analyze the wallet vitalik.eth: what does it hold, and what has it done onchain recently?`,
    },
    {
        id: 'prediction-markets',
        icon: 'prediction',
        title: msg`Explore prediction markets`,
        description: msg`The hottest Polymarket events right now and their odds.`,
        prompt: msg`What are the hottest prediction market events on Polymarket right now, and what are their current odds?`,
    },
    {
        id: 'top-traders',
        icon: 'trader',
        title: msg`Find top prediction traders`,
        description: msg`Who is winning on Polymarket and what they are betting on.`,
        prompt: msg`Who are the top traders on Polymarket right now, and what are they betting on?`,
    },
    {
        id: 'farcaster-catch-up',
        icon: 'social',
        title: msg`Catch up on Farcaster`,
        description: msg`Trending posts, people and channels in the community.`,
        prompt: msg`Catch me up on Farcaster: what posts, people and channels are trending right now?`,
    },
    {
        id: 'crypto-news',
        icon: 'news',
        title: msg`Read the latest Web3 news`,
        description: msg`Today's top stories and why they matter.`,
        prompt: msg`What are today's top Web3 and crypto news stories, and why do they matter?`,
    },
    {
        id: 'build-dashboard',
        icon: 'build',
        title: msg`Build a token watchlist app`,
        description: msg`Generate a live mini app tracking prices of your favorite tokens.`,
        prompt: msg`Build me a live mini app that tracks the prices of BTC, ETH and SOL, with a 24-hour change for each.`,
    },
];
