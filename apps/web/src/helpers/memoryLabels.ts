import { t } from '@lingui/core/macro';

import { formatMemoryTagTitle } from '#/helpers/groupChatMemories.js';
import type { MemoryCategory } from '#/providers/firefly/agent/ChatMemoriesApi.js';

/** Fixed category headers for Memory settings; ids match the agent API. */
export function memoryCategoryLabel(category: MemoryCategory): string {
    switch (category) {
        case 'profile':
            return t`Profile`;
        case 'preferences':
            return t`Preferences`;
        case 'trading':
            return t`Trading`;
        case 'interests':
            return t`Interests`;
        case 'other':
            return t`Other`;
    }
}

/**
 * Topic tag row titles. Known agent tags go through Lingui; anything else is
 * title-cased English so a missing catalog entry cannot render as a hash id.
 */
export function memoryTagLabel(tag: string): string {
    switch (tag) {
        case 'travel':
            return t`Travel`;
        case 'vault':
            return t`Vault`;
        case 'language':
            return t`Language`;
        case 'chains':
            return t`Chains`;
        case 'wallets':
            return t`Wallets`;
        case 'identity':
            return t`Identity`;
        case 'risk_profile':
            return t`Risk Profile`;
        case 'risk':
            return t`Risk`;
        case 'accounts':
            return t`Accounts`;
        case 'work':
            return t`Work`;
        case 'location':
            return t`Location`;
        case 'format':
            return t`Format`;
        case 'tone':
            return t`Tone`;
        case 'tokens':
            return t`Tokens`;
        case 'projects':
            return t`Projects`;
        case 'strategy':
            return t`Strategy`;
        case 'holdings':
            return t`Holdings`;
        case 'family':
            return t`Family`;
        case 'people':
            return t`People`;
        default:
            return formatMemoryTagTitle(tag);
    }
}
