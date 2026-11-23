import { describe, expect, it } from 'vitest';

import { isValidSkillName, skillInstallSource } from '#/helpers/chatSkills.js';

describe('isValidSkillName', () => {
    it('accepts lowercase letters, digits and hyphens', () => {
        expect(isValidSkillName('weekly-report')).toBe(true);
        expect(isValidSkillName('pdf2')).toBe(true);
    });

    it('refuses other characters, a leading hyphen and names over 40 characters', () => {
        expect(isValidSkillName('Weekly')).toBe(false);
        expect(isValidSkillName('my_skill')).toBe(false);
        expect(isValidSkillName('-pdf')).toBe(false);
        expect(isValidSkillName('a'.repeat(41))).toBe(false);
        expect(isValidSkillName('')).toBe(false);
    });

    it('refuses the reserved command names', () => {
        expect(isValidSkillName('compact')).toBe(false);
        expect(isValidSkillName('skills')).toBe(false);
    });
});

describe('skillInstallSource', () => {
    it('returns the link a skill was installed from', () => {
        const url = 'npx skills add anthropics/skills --skill pdf';
        expect(skillInstallSource({ source: { kind: 'link', url } })).toBe(url);
    });

    it('returns null for a skill the user wrote or an unknown kind', () => {
        expect(skillInstallSource({ source: { kind: 'user' } })).toBeNull();
        expect(skillInstallSource({ source: { kind: 'marketplace' } })).toBeNull();
        expect(skillInstallSource({})).toBeNull();
    });
});
