/**
 * Full-viewport decorative layers of the festive atmosphere, mounted straight on `<body>`.
 *
 * Why not render them in the React tree: (1) a direct child of `<body>` sits in the root stacking
 * context, so its z-index compares with the app's `relative z-10` wrapper and the root-level docked
 * panels no matter which provider wraps the component; (2) a layer has to outlive its component to
 * fade out (React removes DOM at once on unmount); (3) StrictMode's mount → unmount → mount must not
 * build the canvas twice or flash. Release is deferred one task, so an immediate re-acquire (StrictMode,
 * or the skin switched back on mid-fade) picks up the same layer and its state.
 *
 * Positioning and the fade live in inline styles on purpose: when the skin turns off, the
 * `html[data-skin]` attribute (and every rule scoped under it) is gone before the fade-out starts.
 */

const FESTIVE_LAYER_FADE_MS = 1500;

interface LayerEntry<T> {
    host: HTMLElement;
    state: T;
    dispose: () => void;
    timer: number | null;
    frame: number | null;
}

const layers = new Map<string, LayerEntry<unknown>>();

export interface FestiveLayerOptions<T> {
    className: string;
    /** Root stacking order; see the call sites for the reasoning of each value. */
    zIndex: number;
    reducedMotion: boolean;
    create: (host: HTMLElement) => { state: T; dispose: () => void };
}

function show(entry: LayerEntry<unknown>) {
    if (entry.frame !== null) cancelAnimationFrame(entry.frame);
    // Two frames: the first commits opacity 0, the second starts the transition from it.
    entry.frame = requestAnimationFrame(() => {
        entry.frame = requestAnimationFrame(() => {
            entry.frame = null;
            entry.host.style.opacity = '1';
        });
    });
}

export function acquireFestiveLayer<T>(key: string, options: FestiveLayerOptions<T>): { host: HTMLElement; state: T } {
    const existing = layers.get(key) as LayerEntry<T> | undefined;
    if (existing) {
        if (existing.timer !== null) window.clearTimeout(existing.timer);
        existing.timer = null;
        show(existing);
        return existing;
    }

    const host = document.createElement('div');
    host.className = options.className;
    host.setAttribute('aria-hidden', 'true');
    Object.assign(host.style, {
        position: 'fixed',
        inset: '0',
        overflow: 'hidden',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: String(options.zIndex),
        opacity: '0',
        transition: options.reducedMotion ? 'none' : `opacity ${FESTIVE_LAYER_FADE_MS}ms ease-out`,
        contain: 'strict',
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.appendChild(host);

    const { state, dispose } = options.create(host);
    const entry: LayerEntry<T> = { host, state, dispose, timer: null, frame: null };
    layers.set(key, entry as LayerEntry<unknown>);
    show(entry as LayerEntry<unknown>);
    return entry;
}

export function releaseFestiveLayer(key: string) {
    const entry = layers.get(key);
    // Unknown key, or a release already pending.
    if (entry?.timer !== null) return;
    entry.timer = window.setTimeout(() => {
        if (entry.frame !== null) cancelAnimationFrame(entry.frame);
        entry.frame = null;
        const instant = entry.host.style.transition === 'none' || document.hidden;
        entry.host.style.opacity = '0';
        entry.timer = window.setTimeout(
            () => {
                layers.delete(key);
                entry.dispose();
                entry.host.remove();
            },
            instant ? 0 : FESTIVE_LAYER_FADE_MS,
        );
    }, 0);
}
