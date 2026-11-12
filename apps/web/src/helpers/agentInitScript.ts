/**
 * Pre-paint inline script for `apps/web/src/app/layout.tsx`. When the native
 * app opens a WebView with `?agent=firefly_app`, it marks `<html data-agent>`
 * (globals.css hides the sidebar) and seeds GA's dataLayer so the first
 * page_view carries the agent dimension before hydration. Keep the string
 * deterministic: its CSP hash below must stay stable.
 */
export const AGENT_INIT_SCRIPT = `(function(){try{var a=new URLSearchParams(location.search).get('agent');if(a==='firefly_app'){document.documentElement.dataset.agent=a;window.dataLayer=window.dataLayer||[];window.dataLayer.push(['set',{agent:a}])}}catch(e){}})();`;

/**
 * sha256 of AGENT_INIT_SCRIPT, in the `script-src` source form.
 * `apps/web/src/proxy/handlers/cspHandler.ts` consumes it; the test in
 * `apps/web/tests/helpers/agentInitScript.test.ts` recomputes it from the script.
 */
export const AGENT_INIT_SCRIPT_CSP_HASH = "'sha256-Aj0gno7c2Mz/0fHSKsXHHM7f2uyGZfQtPwDhv8Yk5CI='";
