// Runs once when a server instance boots (incl. Vercel serverless/production).
export async function register() {
    // Node-only setup lives in a separate module so the Edge Runtime never compiles
    // its Node API usage (e.g. process.emitWarning).
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        await import('#/instrumentation-node.js');
    }
}
