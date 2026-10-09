import { useLingui } from '@lingui/react';
import { useEffect, useState } from 'react';

import { fetchStarterPrompts, type StarterPrompt } from '#/lib/starterPrompts.js';

/**
 * Blank-chat starter prompts, loaded once. `null` while loading; a failed
 * load comes back as an empty list so the carousel just stays hidden.
 */
export function useStarterPrompts(): readonly StarterPrompt[] | null {
    const { i18n } = useLingui();
    const locale = i18n.locale;
    const [prompts, setPrompts] = useState<readonly StarterPrompt[] | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        void fetchStarterPrompts(locale, controller.signal)
            .then(setPrompts)
            .catch(() => {
                if (!controller.signal.aborted) setPrompts([]);
            });

        return () => controller.abort();
    }, [locale]);

    return prompts;
}
