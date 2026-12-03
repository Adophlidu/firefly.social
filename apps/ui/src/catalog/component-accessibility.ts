/**
 * Accessibility notes per component slug, rendered as the "Accessibility" section of a component
 * page and in its Markdown. Each bullet states what the component does today, so a caller knows
 * what is handled and what the call site still owes (an accessible name, a label, …).
 */
export interface ComponentAccessibility {
    /** Keys and what they do. */
    keyboard: string[];
    /** Where focus goes and what it looks like. */
    focus: string[];
    /** Roles, states and properties exposed to assistive technology, and what the caller must supply. */
    aria: string[];
    /** How the component behaves under `prefers-reduced-motion`. */
    motion: string[];
}

const RING = 'Keyboard focus draws a 2px `ring-highlight` ring (`focus-visible` only, so mouse clicks show none).';

export const COMPONENT_ACCESSIBILITY: Record<string, ComponentAccessibility> = {
    popover: {
        keyboard: [
            '`Enter` or `Space` on the trigger toggles the popover; `Esc` closes it.',
            '`Tab` moves through the focusable content inside the popover.',
        ],
        focus: [
            'Opening moves focus into the content; closing returns it to the trigger.',
            'An outside click or focus leaving the popover closes it.',
        ],
        aria: [
            'The trigger carries `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`; the content is `role="dialog"`.',
            'Give the content an accessible name (a heading with `aria-labelledby`, or `aria-label`) when it holds more than a short hint.',
            'A `ClickableButton`-based trigger (`ActionButton`, `IconButton`) needs `enableDefault`, or Radix never sees the click.',
        ],
        motion: [
            'The panel opens instantly. Where `tailwindcss-animate` is loaded (the wallet app) the fade, zoom and slide are `motion-safe` only, so they never run under `prefers-reduced-motion: reduce`.',
        ],
    },
    'dropdown-menu': {
        keyboard: [
            '`Enter`, `Space` or `ArrowDown` on the trigger opens the menu.',
            '`ArrowUp` / `ArrowDown` move between items, `Home` / `End` jump to the first and last, and typing a letter jumps to the next item that starts with it.',
            '`ArrowRight` opens a submenu and `ArrowLeft` closes it; `Enter` or `Space` activates the focused item; `Esc` closes the menu.',
        ],
        focus: [
            'Opening moves focus into the menu; closing returns it to the trigger.',
            'The focused item is highlighted with the item background, not a ring, as in every native menu.',
        ],
        aria: [
            'The trigger carries `aria-haspopup="menu"` and `aria-expanded`; the content is `role="menu"`.',
            'Items are `menuitem`; checkbox and radio items are `menuitemcheckbox` / `menuitemradio` with `aria-checked`.',
            'An icon-only trigger needs an `aria-label`.',
        ],
        motion: [
            'The menu and its submenus open instantly. Where `tailwindcss-animate` is loaded (the wallet app) the fade, zoom and slide are `motion-safe` only, so they never run under `prefers-reduced-motion: reduce`.',
        ],
    },
    select: {
        keyboard: [
            '`Enter`, `Space`, `ArrowDown` or `ArrowUp` on the trigger opens the list; `Esc` closes it.',
            '`ArrowUp` / `ArrowDown` move the highlight, `Home` / `End` jump to the ends, and typing jumps to a matching item; `Enter` or `Space` picks the highlighted item.',
        ],
        focus: [RING, 'Opening moves focus to the selected item (or the first); closing returns it to the trigger.'],
        aria: [
            'The trigger is `role="combobox"` with `aria-expanded`; the list is `role="listbox"` and items are `role="option"` with `aria-selected`.',
            'Name the trigger with a visible label (`Field` / `FieldLabel`, or `htmlFor` + `id`) or `aria-label`.',
            'A hidden native `<select>` mirrors the value so it posts with a form.',
        ],
        motion: [
            'The list opens instantly. Where `tailwindcss-animate` is loaded (the wallet app) the fade, zoom and slide are `motion-safe` only, so they never run under `prefers-reduced-motion: reduce`.',
        ],
    },
    'radio-group': {
        keyboard: [
            '`Tab` enters the group once, on the checked item (or the first); it does not stop on every radio.',
            '`ArrowDown` / `ArrowRight` and `ArrowUp` / `ArrowLeft` move to the next or previous item and check it, wrapping at the ends; `Space` checks the focused item.',
        ],
        focus: [RING, 'Disabled items are skipped by arrow navigation.'],
        aria: [
            'The group is `role="radiogroup"` and each item is `role="radio"` with `aria-checked`.',
            'Each item needs a label: `<label htmlFor>` pointing at the item `id`, or `aria-label`. Name the group with `aria-label` or `aria-labelledby`.',
        ],
        motion: ['No motion. State changes are instant.'],
    },
    checkbox: {
        keyboard: ['`Space` toggles the checkbox. `Enter` does not, following the WAI-ARIA checkbox pattern.'],
        focus: [RING, 'Clicking the associated `<label>` toggles the box.'],
        aria: [
            'A `button` with `role="checkbox"` and `aria-checked` of `true`, `false` or `mixed` (the indeterminate state).',
            'Needs a label: `<label htmlFor>` pointing at the `id`, or `aria-label`.',
            'Set `aria-invalid` and `aria-describedby` from `useField()` when it sits in a `Field`.',
        ],
        motion: ['No motion. State changes are instant.'],
    },
    switch: {
        keyboard: ['`Space` toggles the switch.'],
        focus: [
            "The switch is a focusable `button`. It draws no ring of its own, so the browser's default focus indicator shows on keyboard focus.",
        ],
        aria: [
            '`role="switch"` with `aria-checked`.',
            'It renders no label. Pass `aria-label`, or pair it with a Headless UI `Label`, so the control has a name.',
            '`loading` swaps the thumb for a spinner but does not announce anything; keep the surrounding text accurate.',
        ],
        motion: [
            'Known gap: the track and thumb slide with a CSS `transition` that does not yet honour `prefers-reduced-motion`.',
        ],
    },
    field: {
        keyboard: [
            'No keys of its own. Clicking `FieldLabel` focuses the control, because `htmlFor` points at the shared `id`.',
        ],
        focus: [
            'Focus stays on the control. Errors do not steal focus; move it to the first invalid control on submit.',
        ],
        aria: [
            '`FieldLabel` sets `htmlFor` to the generated `id`; the control must put that `id` on itself (`useField().id`). `FormInput` and `FormTextarea` do this on their own inside a `Field`.',
            "Add `descriptionId` (and `errorId` while an error shows) to the control's `aria-describedby`, and set `aria-invalid` from `useField().invalid`.",
            '`FieldError` is `role="alert"`, so a new error is announced as soon as it renders. It renders nothing while empty.',
        ],
        motion: ['No motion.'],
    },
    tooltip: {
        keyboard: [
            'Keyboard focus on the trigger shows the tooltip and blur hides it; `Esc` dismisses it (WCAG 1.4.13).',
            'Focus from a mouse click, or a modal handing focus back to its trigger, does not open it.',
        ],
        focus: ['The tooltip itself is never focusable. Do not put interactive content in it.'],
        aria: [
            'The tooltip is supplemental. It does not name the trigger: an icon-only trigger needs its own `aria-label` (`IconButton` sets one from `label`).',
            'Hidden on touch devices (`hover:none`) and skipped on mobile unless `enableOnMobile`, so never put required information in it.',
        ],
        motion: ['No animation: `duration={0}`.'],
    },
    'action-button': {
        keyboard: ['A native `<button>`: `Enter` and `Space` activate it.'],
        focus: [RING, '`loading` disables the button, which removes it from the tab order.'],
        aria: [
            'Its text is its accessible name. Keep it a verb phrase; do not rely on an icon alone.',
            '`disabled` and `loading` set the native `disabled` attribute.',
            'Click handlers call `preventDefault` and `stopPropagation` unless `enableDefault` / `enablePropagate` is set (always skipped for `type="submit"`).',
        ],
        motion: ['The loading spinner stops rotating under `prefers-reduced-motion: reduce`.'],
    },
    'icon-button': {
        keyboard: ['A native `<button>`: `Enter` and `Space` activate it.'],
        focus: [RING, 'The tooltip with the label also shows on keyboard focus.'],
        aria: [
            '`label` is required and becomes `aria-label`, the accessible name. The `tooltip` prop only changes what the tooltip shows.',
            'Keep the label an action ("Close", "Copy link"), not the icon name.',
        ],
        motion: ['The loading spinner stops rotating under `prefers-reduced-motion: reduce`.'],
    },
    'tab-bar': {
        keyboard: [
            '`Tab` enters the strip on the selected tab (or the first); `ArrowLeft` / `ArrowRight` move focus between tabs, wrapping unless `loop` is off.',
            '`Home` / `End` (and `PageUp` / `PageDown`) jump to the first and last tab. Disabled tabs are skipped; `Enter` or `Space` selects the focused tab.',
        ],
        focus: ['Focus moves with the arrow keys; the selected tab keeps the tab stop (roving tabindex).'],
        aria: [
            'The strip is `role="tablist"` and each item is `role="tab"` with `aria-selected`.',
            'There are no panels: the tabs filter a list, so there is no `aria-controls`. Name the strip with `aria-label`.',
        ],
        motion: ['No motion.'],
    },
    'underline-tabs': {
        keyboard: ['The tabs are links or buttons in a `<nav>`: `Tab` moves between them and `Enter` activates one.'],
        focus: [
            RING,
            'The active tab is centred in the strip when it changes; the scroll arrows are buttons in the tab order.',
        ],
        aria: [
            'The strip is a `<nav aria-label="Tabs">`; the active tab has `aria-current="page"`. It is navigation, not a `tablist`.',
            'The scroll arrows have `aria-label`s ("Scroll tabs left" / "Scroll tabs right").',
        ],
        motion: ['The sticky-header offset transition is switched off under `prefers-reduced-motion: reduce`.'],
    },
    snackbar: {
        keyboard: [
            'The action and the close button (an `IconButton` with a label) are ordinary buttons in the tab order.',
            'The auto-dismiss timer is held while a snackbar is hovered or holds keyboard focus (WCAG 2.2.1), and resumes when both let go.',
        ],
        focus: ['A snackbar never takes focus when it appears, so it does not interrupt typing.'],
        aria: [
            'The container is `role="status"` with `aria-live="polite"` and is mounted before any toast, so each new message is announced as it is added (WCAG 4.1.3).',
            'Keep messages short, and do not make a snackbar the only place an error is reported.',
        ],
        motion: [
            'Known gap: the slide-in and slide-out (200–300ms `transform` transitions) do not yet honour `prefers-reduced-motion`. The stacking logic waits for the `transitionend` event, so it needs reworking before the transition can be turned off.',
        ],
    },
    alert: {
        keyboard: ['No keys of its own. An `AlertAction` holds ordinary buttons or links.'],
        focus: ['An alert never takes focus.'],
        aria: [
            '`role="alert"`: a screen reader announces it immediately when it is rendered, so use it for something that needs attention, not for static notes.',
            'Colour is never the only signal: the title and an optional icon say what happened.',
        ],
        motion: ['No motion.'],
    },
    loading: {
        keyboard: ['Not interactive.'],
        focus: ['Not focusable.'],
        aria: [
            '`Loading` and `LoadingIcon` are `role="status"` with an `aria-label` that defaults to a localised "Loading". Pass `aria-label` for something more specific.',
        ],
        motion: ['The spinner stops rotating under `prefers-reduced-motion: reduce` (`motion-reduce:animate-none`).'],
    },
    skeleton: {
        keyboard: ['Not interactive.'],
        focus: ['Not focusable.'],
        aria: [
            'Each block is `aria-hidden`. If the wait matters to a screen reader, put `role="status"` and an `aria-label` on the container that holds the blocks.',
        ],
        motion: ['The pulse stops under `prefers-reduced-motion: reduce` (`motion-reduce:animate-none`).'],
    },
};
