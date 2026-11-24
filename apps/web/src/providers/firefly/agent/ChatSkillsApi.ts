import { EveApiError, eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

/** `on-demand` lists the skill every turn; `deferred` leaves it for the model to find by searching. */
export type ChatSkillApplicationMode = 'on-demand' | 'deferred';

/** Where a skill came from. Unknown kinds may be added later; render nothing for them. */
type ChatSkillSource = { readonly kind: 'link'; readonly url: string } | { readonly kind: 'user' };

/** One of the caller's own skills; `active` once a version is live, else `draft`. */
export interface ChatSkill {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly source?: ChatSkillSource | { readonly kind: string };
    readonly status: 'active' | 'draft';
    readonly liveVersion: number | null;
    readonly latestVersion: number;
    readonly applicationMode: ChatSkillApplicationMode;
    /** What the skill expects after `/name`; absent when it has none. Plain text. */
    readonly argumentHint?: string;
    /** Display name from the skill text's opening `# Heading`; absent without one. Plain text. */
    readonly title?: string;
    readonly updatedAt: string;
}

interface ChatSkillInstall {
    readonly source: string;
    readonly status: 'running' | 'saved' | 'failed';
    readonly failure: string | null;
    readonly skillName: string | null;
    readonly version: number | null;
    readonly createdAt: string;
    readonly finishedAt: string | null;
}

export interface ChatSkillsResult {
    readonly skills: readonly ChatSkill[];
    /** The last ten installs from a link. */
    readonly installs: readonly ChatSkillInstall[];
}

export interface ChatSkillVersionSummary {
    readonly version: number;
    readonly status: 'active' | 'draft' | 'superseded';
    readonly description: string;
    readonly warnings: readonly string[];
    readonly createdAt: string;
}

interface ChatSkillVersion extends ChatSkillVersionSummary {
    readonly applicationMode: ChatSkillApplicationMode;
    readonly argumentHint?: string;
    readonly title?: string;
    /** SKILL.md's body without frontmatter; only with `full`. */
    readonly instructions?: string;
    readonly files: ReadonlyArray<{ readonly path: string; readonly size: number }>;
}

export interface ChatSkillDetail {
    readonly skill: ChatSkill;
    readonly versions: readonly ChatSkillVersionSummary[];
    readonly version: ChatSkillVersion;
}

/**
 * `instructions` is the SKILL.md text and may open with `description:` / `argument-hint:` frontmatter;
 * `description` and `argumentHint` beside it win over that frontmatter. One of the two must give a description.
 */
export interface ChatSkillDraft {
    readonly name: string;
    readonly instructions: string;
    readonly description?: string;
    readonly argumentHint?: string;
}

export interface ChatSkillCreated {
    readonly name: string;
    /** `draft` when the checks warned; show `warnings` before publishing it. */
    readonly status: 'active' | 'draft';
    readonly version: number;
    readonly warnings: readonly string[];
}

function skillPath(name: string) {
    return `/api/skills/${encodeURIComponent(name)}`;
}

/** The caller's skills. Empty when the agent runs without a database (503). */
export async function listChatSkills(): Promise<ChatSkillsResult> {
    try {
        return await eveApiFetch<ChatSkillsResult>('/api/skills');
    } catch (error) {
        if (error instanceof EveApiError && error.status === 503) return { skills: [], installs: [] };
        throw error;
    }
}

/** One skill with its versions, and one version (the live one by default) with its text. */
export function getChatSkill(name: string, version?: number): Promise<ChatSkillDetail> {
    const params = new URLSearchParams({ full: 'true' });
    if (version !== undefined) params.set('version', String(version));
    return eveApiFetch(`${skillPath(name)}?${params}`);
}

/** Saves a single-file skill; it goes live at once unless the checks warn. */
export async function createChatSkill(draft: ChatSkillDraft): Promise<ChatSkillCreated> {
    const { skill } = await eveApiFetch<{ skill: ChatSkillCreated }>('/api/skills', {
        method: 'POST',
        body: JSON.stringify(draft),
    });
    return skill;
}

/** Makes a version live; an earlier version rolls back to it. */
export function publishChatSkill(name: string, version: number): Promise<unknown> {
    return eveApiFetch(`${skillPath(name)}/publish`, { method: 'POST', body: JSON.stringify({ version }) });
}

export function setChatSkillMode(name: string, applicationMode: ChatSkillApplicationMode): Promise<unknown> {
    return eveApiFetch(skillPath(name), { method: 'PATCH', body: JSON.stringify({ applicationMode }) });
}

/** Deletes the skill with every version. */
export function deleteChatSkill(name: string): Promise<unknown> {
    return eveApiFetch(skillPath(name), { method: 'DELETE' });
}
