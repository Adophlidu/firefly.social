import { describe, expect, it } from 'vitest';

import { ARTIFACT_VIEW_INIT_SCRIPT, ARTIFACT_VIEW_STORAGE_KEY } from '#/lib/artifactViewPreference.js';

describe('artifact view init script', () => {
    it('publishes only a stored list or grid choice before the skeleton paints', () => {
        expect(ARTIFACT_VIEW_INIT_SCRIPT).toBe(
            `try{var view=localStorage.getItem(${JSON.stringify(ARTIFACT_VIEW_STORAGE_KEY)});if(view==="list"||view==="grid")document.documentElement.setAttribute("data-artifacts-view",view)}catch(e){}`,
        );
    });
});
