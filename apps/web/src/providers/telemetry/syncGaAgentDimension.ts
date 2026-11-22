import { Agent } from '@dimensiondev/enums';

import { gtag } from '#/providers/telemetry/gtag.js';

/**
 * Keep GA's `agent` parameter in sync with AgentProvider so automatic
 * page_views (after the first) and custom events share the same dimension.
 */
export function syncGaAgentDimension(agent: Agent | null) {
    gtag('set', { agent: agent ?? Agent.Browser });
}
