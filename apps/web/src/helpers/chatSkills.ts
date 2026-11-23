import type { ChatSkill } from '#/providers/firefly/agent/ChatSkillsApi.js';

/** Names the agent keeps for its own slash commands. */
const RESERVED_SKILL_NAMES = new Set([
    'clear',
    'compact',
    'help',
    'new',
    'start',
    'stop',
    'settings',
    'skills',
    'manage',
]);

/** 1 to 40 lowercase letters, digits and hyphens, and not a reserved command. The agent checks again. */
export function isValidSkillName(name: string): boolean {
    return /^[a-z0-9][a-z0-9-]{0,39}$/.test(name) && !RESERVED_SKILL_NAMES.has(name);
}

/** What a skill was installed from, or null for one the user wrote (or a source kind this client doesn't know). */
export function skillInstallSource(skill: Pick<ChatSkill, 'source'>): string | null {
    const source = skill.source;
    return source?.kind === 'link' && 'url' in source ? source.url : null;
}
