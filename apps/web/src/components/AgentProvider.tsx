'use client';

import { Agent } from '@dimensiondev/enums';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import { createContext, type ReactNode, useContext, useEffect, useSyncExternalStore } from 'react';

import { usePathname } from '#/esm/navigation.js';
import { syncGaAgentDimension } from '#/providers/telemetry/syncGaAgentDimension.js';

const AgentContext = createContext<Agent | null>(null);

export function useAgent() {
    return useContext(AgentContext);
}

// Read the ?agent query param synchronously from window.location.search.
// We deliberately avoid useSearchParams() here: it forces a Suspense boundary
// above the provider, and during cold navigations to dynamic routes that boundary
// (previously a no-fallback <Suspense> in the locale layout) collapses the entire
// app shell — sidebars included — into a blank flash. useSyncExternalStore keeps
// the shell synchronous while still reading ?agent on the client.
const readAgentParam = (): Agent | null => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('agent');
    return raw && isValidEnumValue(raw, Agent) ? (raw as Agent) : null;
};

// ?agent is a native-app launch param, constant for the lifetime of a session,
// so there is nothing to subscribe to.
const noopSubscribe = () => () => {};
const nullServerSnapshot = () => null;

export function AgentProvider({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    // getServerSnapshot=null keeps SSR consistent (agent always null server-side)
    // and avoids a hydration mismatch: the first client render uses the server
    // snapshot, then React synchronously switches to the client snapshot.
    const agentParam = useSyncExternalStore(noopSubscribe, readAgentParam, nullServerSnapshot);
    const agent = agentParam ?? (pathname?.startsWith('/frame') ? Agent.FireflyApp : null);

    // Keep <html data-agent> in sync with the resolved agent. The inline head script
    // primes it pre-paint (globals.css hides the sidebar) to avoid a first-frame flash;
    // post-hydration this owns the value so the CSS hint never lingers when the agent
    // resolves to null (e.g. after a navigation that drops ?agent). <html> carries
    // suppressHydrationWarning, so mutating it here is safe. Also mirrors the value
    // into GA so page_views after hydration keep the same agent dimension.
    useEffect(() => {
        if (agent === Agent.FireflyApp) document.documentElement.dataset.agent = Agent.FireflyApp;
        else delete document.documentElement.dataset.agent;
        syncGaAgentDimension(agent);
    }, [agent]);

    return <AgentContext value={agent}>{children}</AgentContext>;
}
