import { setupAndActiveI18n } from '#/i18n/server.js';
import { DEFAULT_STARTER_PROMPTS } from '#/lib/defaultStarterPrompts.js';
import { localizeStarterPrompts } from '#/lib/starterPrompts.js';

// Placeholder: serves the built-in list. Per-user targeting goes here later.
export function GET(request: Request) {
    const locale = new URL(request.url).searchParams.get('locale') ?? '';
    const prompts = localizeStarterPrompts(DEFAULT_STARTER_PROMPTS, setupAndActiveI18n(locale));
    return Response.json({ prompts }, { headers: { 'Cache-Control': 'public, max-age=300' } });
}
