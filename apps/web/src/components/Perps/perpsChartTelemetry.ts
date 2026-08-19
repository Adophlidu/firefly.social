import { formatKlineMessage, type KlineMessages } from '@dimensiondev/kline-core/react';

export type PerpsChartChangeType = 'draw' | 'time' | 'range' | 'graph type' | 'y axis type' | 'screenshot' | 'max';

const RANGE_PRESET_LABELS = new Set(['1D', '1W', '1M', 'ALL']);

function isRangeMenuOpen(root: Element, messages: KlineMessages) {
    return [...root.querySelectorAll('button[aria-expanded="true"]')].some(
        (button) => button.getAttribute('aria-label') === messages['toolbar.range.label'],
    );
}

export function resolvePerpsChartChangeType(
    target: Element,
    root: Element,
    messages: KlineMessages,
): PerpsChartChangeType | undefined {
    const menuItem = target.closest('[role="menuitem"]');
    if (menuItem && isRangeMenuOpen(root, messages) && RANGE_PRESET_LABELS.has(menuItem.textContent?.trim() ?? '')) {
        return 'range';
    }

    const label = target.closest('button')?.getAttribute('aria-label');
    if (!label) return undefined;

    const rangeLabels = [...RANGE_PRESET_LABELS].map((range) =>
        formatKlineMessage(messages['toolbar.range.showLast'], { label: range }),
    );
    if (rangeLabels.includes(label)) return 'range';
    if (label === messages['toolbar.screenshot.tooltip']) return 'screenshot';
    if (label === messages['toolbar.fullscreen.enter'] || label === messages['toolbar.fullscreen.exit']) return 'max';

    const isDrawingAction = Object.entries(messages).some(
        ([key, value]) => (key.startsWith('drawing.tool.') || key.startsWith('drawing.action.')) && value === label,
    );
    return isDrawingAction ? 'draw' : undefined;
}
