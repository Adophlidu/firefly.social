export interface ComposeActionTriggerProps {
    /** Whether this action's panel is the one open in the shared desktop popover. */
    expanded: boolean;
    /** Called with the pill element so the shared popover can align with it. */
    onToggle: (anchor: HTMLElement) => void;
}
