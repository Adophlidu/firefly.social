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

/** The `description:` of a SKILL.md text's opening `---` frontmatter, or null. The agent parses it again. */
export function skillFrontmatterDescription(text: string): string | null {
    const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text.trimStart());
    if (!match) return null;
    const line = match[1].split(/\r?\n/).find((entry) => /^description\s*:/.test(entry));
    const value = line
        ?.replace(/^description\s*:/, '')
        .trim()
        .replace(/^(['"])(.*)\1$/, '$2')
        .trim();
    return value || null;
}

const MAX_DERIVED_DESCRIPTION_LENGTH = 200;

/**
 * A description taken from a skill's instructions, for when they carry no frontmatter one:
 * the first paragraph that is not a heading (or the first heading), on one line and capped.
 */
export function skillDescriptionFromInstructions(text: string): string | null {
    const body = text.trimStart().replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '');
    const blocks = body
        .split(/\r?\n\s*\r?\n/)
        .map((block) => block.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    const block = blocks.find((entry) => !entry.startsWith('#')) ?? blocks[0];
    const value = block?.replace(/^#+\s*/, '').trim();
    if (!value) return null;
    return value.length > MAX_DERIVED_DESCRIPTION_LENGTH
        ? `${value.slice(0, MAX_DERIVED_DESCRIPTION_LENGTH - 1).trimEnd()}…`
        : value;
}
