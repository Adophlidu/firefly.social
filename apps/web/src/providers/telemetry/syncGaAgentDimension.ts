import { Agent } from '@dimensiondev/enums';

/**
 * Keep GA's `agent` parameter in sync with AgentProvider so automatic
 * page_views (after the first) and custom events share the same dimension.
 * Prefers `gtag('set')` when the Next GA snippet has loaded; otherwise queues
 * on `dataLayer` for the pre-paint / late-load case.
 */
export function syncGaAgentDimension(agent: Agent | null) {
    if (typeof window === 'undefined') return;

    const value = agent ?? Agent.Browser;
    const w = window as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
    w.dataLayer = w.dataLayer ?? [];

    if (typeof w.gtag === 'function') {
        w.gtag('set', { agent: value });
        return;
    }

    w.dataLayer.push(['set', { agent: value }]);
}
