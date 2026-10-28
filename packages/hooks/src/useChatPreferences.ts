import {
    CHAT_PREFERENCES_CHANGE_EVENT,
    CHAT_PREFERENCES_STORAGE_KEY,
    type ChatPreferences,
    DEFAULT_CHAT_PREFERENCES,
    parseChatPreferences,
    readChatPreferencesRaw,
} from '@dimensiondev/utils/chatPreferences';
import { useSyncExternalStore } from 'react';

function subscribe(onStoreChange: () => void) {
    // `storage` carries writes from the other document (host ↔ chat iframe); the custom event carries our own.
    const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === CHAT_PREFERENCES_STORAGE_KEY) onStoreChange();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(CHAT_PREFERENCES_CHANGE_EVENT, onStoreChange);
    return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(CHAT_PREFERENCES_CHANGE_EVENT, onStoreChange);
    };
}

// Re-parse only when the raw string changes, so the snapshot keeps its identity between renders.
let cachedRaw: string | null | undefined;
let cachedValue: ChatPreferences = DEFAULT_CHAT_PREFERENCES;

function getSnapshot(): ChatPreferences {
    const raw = readChatPreferencesRaw();
    if (raw !== cachedRaw) {
        cachedRaw = raw;
        cachedValue = parseChatPreferences(raw);
    }
    return cachedValue;
}

function getServerSnapshot(): ChatPreferences {
    return DEFAULT_CHAT_PREFERENCES;
}

/** Live device-local chat preferences; write them with `writeChatPreferences`. */
export function useChatPreferences(): ChatPreferences {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
