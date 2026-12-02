/**
 * Pre-paint inline script for `apps/web/src/app/root-document.tsx`. When the native
 * app opens a WebView with `?agent=firefly_app`, it marks `<html data-agent>`
 * (globals.css hides the sidebar). It also queues `gtag('set', { agent })`
 * ahead of GA's `config`, so the first page_view carries the agent dimension.
 * gtag only reads `arguments` objects from dataLayer, not arrays.
 * Keep the string deterministic: its CSP hash below must stay stable.
 */
export const AGENT_INIT_SCRIPT = `(function(){try{var a=new URLSearchParams(location.search).get('agent')==='firefly_app'?'firefly_app':'browser';if(a==='firefly_app'){document.documentElement.dataset.agent=a}window.dataLayer=window.dataLayer||[];(function(){window.dataLayer.push(arguments)})('set',{agent:a})}catch(e){}})();`;

/**
 * sha256 of AGENT_INIT_SCRIPT, in the `script-src` source form.
 * `apps/web/src/proxy/handlers/cspHandler.ts` consumes it; the test in
 * `apps/web/tests/helpers/agentInitScript.test.ts` recomputes it from the script.
 */
export const AGENT_INIT_SCRIPT_CSP_HASH = "'sha256-2OKtT48vIxYX8MmozSQz6jYl9VHuyqv1KAnjrS2Vgek='";
