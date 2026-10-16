/**
 * eve's skill loader has reached the client under three tool names: the
 * `load_skill` tool itself, the `eve:load-skill` part eve's client emitted
 * before 0.76, and `eve__skill` since then. Fold them into one so a skill load
 * gets its title, summary and activity group whichever eve the agent runs.
 */
export const SKILL_TOOL_NAME = 'eve__skill';

const SKILL_TOOL_ALIASES = new Set(['load_skill', 'eve:load-skill', SKILL_TOOL_NAME]);

export function canonicalToolName(toolName: string): string {
    return SKILL_TOOL_ALIASES.has(toolName) ? SKILL_TOOL_NAME : toolName;
}
