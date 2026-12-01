import { useComposeModalContext } from '#/modals/ComposeModal/context.js';

/** Class names of the action pills: bordered in the compose modal, plain highlighted text inline (as X does). */
export function usePillStyles() {
    const inline = useComposeModalContext().variant === 'inline';
    return {
        pill: inline ? 'py-1 font-bold' : 'rounded-lg border border-secondaryLine p-2',
        text: inline ? 'text-highlight' : 'text-main',
        chevron: inline ? 'text-highlight' : 'text-secondary',
    };
}
