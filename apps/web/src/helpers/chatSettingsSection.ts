export const CHAT_SETTINGS_NAV_SECTIONS = [
    'general',
    'appearance',
    'usage',
    'memory',
    'privacy',
    'skills',
    'connections',
    'computer',
] as const;

export type ChatSettingsNavSection = (typeof CHAT_SETTINGS_NAV_SECTIONS)[number];

/**
 * A nav section id opens on that section; `redeem` opens on Usage with its Redeem sub-page showing;
 * `shared` opens on Privacy with the Shared chats list showing.
 */
export type ChatSettingsSection = ChatSettingsNavSection | 'redeem' | 'shared';

export function parseChatSettingsSection(value: string | undefined): ChatSettingsSection | undefined {
    if (value === 'redeem' || value === 'shared') return value;
    return CHAT_SETTINGS_NAV_SECTIONS.find((section) => section === value);
}

/** `/chat/settings/<section>`, with `from` as the thread Back returns to. */
export function buildChatSettingsPath(section?: ChatSettingsSection, from?: string) {
    const path = section ? `/chat/settings/${section}` : '/chat/settings';
    return from ? `${path}?${new URLSearchParams({ from })}` : path;
}
