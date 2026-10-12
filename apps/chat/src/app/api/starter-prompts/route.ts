import { setupAndActiveI18n } from '#/i18n/server.js';
import { DEFAULT_STARTER_PROMPTS } from '#/lib/defaultStarterPrompts.js';
import { getStarterPromptsRotationTtl, localizeStarterPrompts, rotateStarterPrompts } from '#/lib/starterPrompts.js';

/** How many suggestions one load shows: three carousel pages on desktop. */
const STARTER_PROMPTS_COUNT = 9;

// Placeholder: serves a rotating slice of the built-in list. Per-user targeting goes here later.
export async function GET(request: Request) {
    // Fake 300-800ms latency until the real recommendation backend lands.
    await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 500));
    const now = Date.now();
    const locale = new URL(request.url).searchParams.get('locale') ?? '';
    const descriptors = rotateStarterPrompts(DEFAULT_STARTER_PROMPTS, now, STARTER_PROMPTS_COUNT);
    const prompts = localizeStarterPrompts(descriptors, setupAndActiveI18n(locale));
    // Cache only until the window rolls over, so the next load picks up the new order.
    return Response.json(
        { prompts },
        { headers: { 'Cache-Control': `public, max-age=${getStarterPromptsRotationTtl(now)}` } },
    );
}
