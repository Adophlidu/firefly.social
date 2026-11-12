import { Agent } from '@dimensiondev/enums';

/**
 * Keep GA's `agent` parameter in sync with AgentProvider so automatic
 * page_views (after the first) and custom events share the same dimension.
 * Pushes an `arguments` object exactly like the gtag snippet does: gtag.js
 * ignores plain arrays on dataLayer.
 */
export function syncGaAgentDimension(agent: Agent | null) {
    if (typeof window === 'undefined') return;

    const w = window as Window & { dataLayer?: unknown[] };
    const dataLayer = (w.dataLayer ??= []);
    const gtag = function () {
        dataLayer.push(arguments);
    } as (...args: unknown[]) => void;
    gtag('set', { agent: agent ?? Agent.Browser });
}
