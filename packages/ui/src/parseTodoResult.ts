/**
 * Eve's framework `todo` tool (TODO_INPUT_SCHEMA / TODO_OUTPUT_SCHEMA):
 * `{ todos?: { content, priority, status }[] }` in, the same list plus
 * `{ counts }` out. Status is `pending` | `in_progress` | `completed` | `cancelled`.
 */

export type TodoItemStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface TodoItemView {
    readonly content: string;
    readonly status: TodoItemStatus;
}

/** True when every item is completed or cancelled — no remaining work. */
export function areTodosFinished(items: readonly TodoItemView[]): boolean {
    return items.length > 0 && items.every((item) => item.status === 'completed' || item.status === 'cancelled');
}

const STATUSES = new Set<TodoItemStatus>(['pending', 'in_progress', 'completed', 'cancelled']);

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function asString(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
}

function parseJsonValue(value: unknown): unknown {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;

    try {
        return JSON.parse(trimmed);
    } catch {
        return value;
    }
}

function parseStatus(value: unknown): TodoItemStatus {
    if (value === 'in-progress') return 'in_progress';
    if (typeof value === 'string' && STATUSES.has(value as TodoItemStatus)) return value as TodoItemStatus;
    return 'pending';
}

function parseItems(value: unknown): TodoItemView[] | null {
    const unwrapped = parseJsonValue(value);
    const record = asRecord(unwrapped);
    const list = Array.isArray(unwrapped) ? unwrapped : record?.todos;
    if (!Array.isArray(list) || list.length === 0) return null;

    const items: TodoItemView[] = [];
    for (const entry of list) {
        const item = asRecord(entry);
        const content = asString(item?.content) ?? asString(item?.title) ?? asString(item?.text);
        if (!content) continue;
        items.push({ content, status: parseStatus(item?.status) });
    }

    return items.length > 0 ? items : null;
}

/** Prefers the returned list; falls back to the in-flight input while the call is running. */
export function parseTodoResult(input: unknown, output: unknown): TodoItemView[] | null {
    return parseItems(output) ?? parseItems(input);
}
