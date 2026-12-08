/**
 * Guidelines that live inside a component page instead of on their own route. Each one is rendered
 * as the "Guidelines" section of its primary component page (`/<category>/<component>#guidelines`),
 * and `/guidelines/<slug>` redirects there. Pure data with no imports: next.config.ts reads it too.
 */
interface MergedGuideline {
    title: string;
    /** Category and slug of the component page that carries the section. */
    category: string;
    component: string;
}

export const MERGED_GUIDELINES: Record<string, MergedGuideline> = {
    button: { title: 'Button', category: 'buttons', component: 'action-button' },
    'icon-button': { title: 'Icon button', category: 'buttons', component: 'icon-button' },
    badge: { title: 'Badge', category: 'data-display', component: 'badge' },
    loading: { title: 'Loading', category: 'feedback', component: 'loading' },
    skeleton: { title: 'Skeleton', category: 'feedback', component: 'skeleton' },
    snackbar: { title: 'Snackbar', category: 'feedback', component: 'snackbar' },
    'empty-state': { title: 'Empty state', category: 'feedback', component: 'no-results-fallback' },
    menu: { title: 'Menu', category: 'overlays', component: 'menu-group' },
    tabs: { title: 'Tabs', category: 'navigation', component: 'tabs' },
    alert: { title: 'Alert', category: 'feedback', component: 'alert' },
    'festive-skin': { title: 'Christmas skin', category: 'seasonal', component: 'festive-garland' },
};

/** Path of a merged guideline inside the app (basePath excluded), anchored at its section. */
export function mergedGuidelinePath(slug: string): string | undefined {
    const merged = MERGED_GUIDELINES[slug];
    return merged ? `/${merged.category}/${merged.component}#guidelines` : undefined;
}
