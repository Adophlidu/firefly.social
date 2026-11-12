import { Agent } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

/**
 * Resolve the native-app / frame agent for telemetry. Prefers the pre-paint
 * `<html data-agent>` hint, then `?agent`, then `/frame` paths (same rules as
 * AgentProvider). Browser is the default so GA can filter WebViews without a
 * path allowlist.
 */
export function resolvePublicAgent(): Agent {
    if (typeof document !== 'undefined') {
        const fromDataset = document.documentElement.dataset.agent;
        if (fromDataset && isValidEnumValue(fromDataset, Agent)) return fromDataset as Agent;
    }

    if (!bom.location) return Agent.Browser;

    const fromQuery = new URLSearchParams(bom.location.search).get('agent');
    if (fromQuery && isValidEnumValue(fromQuery, Agent)) return fromQuery as Agent;

    if (stripLocalePathname(bom.location.pathname).startsWith('/frame')) return Agent.FireflyApp;

    return Agent.Browser;
}
