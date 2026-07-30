import type { PerpsFavoriteChanged } from '@dimensiondev/iframe-bridge';

type Listener = (change: PerpsFavoriteChanged) => void;

const listeners = new Set<Listener>();

export function publishPerpsFavoriteState(change: PerpsFavoriteChanged) {
    listeners.forEach((listener) => listener(change));
}

export function subscribeToPerpsFavoriteChanges(listener: Listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
