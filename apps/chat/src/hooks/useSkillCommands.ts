import { useEffect, useState } from 'react';

import { listSkillCommands, type SkillCommand } from '#/lib/api.js';

/**
 * The user's live skills for the composer's slash menu. Refetched when the
 * window regains focus, since skills are written in settings and in other
 * chats. A failure (signed out, no database) leaves the menu without them.
 */
export function useSkillCommands(): readonly SkillCommand[] {
    const [skills, setSkills] = useState<readonly SkillCommand[]>([]);

    useEffect(() => {
        let cancelled = false;
        const load = () => {
            listSkillCommands().then(
                (next) => {
                    if (!cancelled) setSkills(next);
                },
                () => undefined,
            );
        };
        load();
        window.addEventListener('focus', load);
        return () => {
            cancelled = true;
            window.removeEventListener('focus', load);
        };
    }, []);

    return skills;
}
