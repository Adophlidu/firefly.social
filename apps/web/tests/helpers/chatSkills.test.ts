import { describe, expect, it } from 'vitest';

import {
    isValidSkillName,
    skillDescriptionFromInstructions,
    skillFrontmatterDescription,
    skillInstallSource,
} from '#/helpers/chatSkills.js';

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

describe('skillFrontmatterDescription', () => {
    it('reads the description of an opening frontmatter block', () => {
        expect(skillFrontmatterDescription('---\ndescription: When I ask for a report.\n---\n# Report')).toBe(
            'When I ask for a report.',
        );
        expect(skillFrontmatterDescription('---\nargument-hint: [days]\ndescription: "Quoted"\n---\n')).toBe('Quoted');
    });

    it('returns null without frontmatter, without a description or with an empty one', () => {
        expect(skillFrontmatterDescription('# Report\ndescription: not frontmatter')).toBeNull();
        expect(skillFrontmatterDescription('---\nargument-hint: [days]\n---\nbody')).toBeNull();
        expect(skillFrontmatterDescription('---\ndescription:\n---\nbody')).toBeNull();
        expect(skillFrontmatterDescription('---\ndescription: unclosed')).toBeNull();
    });
});

describe('skillDescriptionFromInstructions', () => {
    it('takes the first paragraph that is not a heading, on one line', () => {
        expect(skillDescriptionFromInstructions('# Weekly report\n\nSummarize my\nweek.\n\n1. Step')).toBe(
            'Summarize my week.',
        );
        expect(skillDescriptionFromInstructions('---\nargument-hint: [days]\n---\n\nDo the thing.')).toBe(
            'Do the thing.',
        );
    });

    it('falls back to the heading and caps long text', () => {
        expect(skillDescriptionFromInstructions('## Weekly report')).toBe('Weekly report');
        const long = skillDescriptionFromInstructions('a'.repeat(500));
        expect(long).toHaveLength(200);
        expect(long?.endsWith('…')).toBe(true);
    });

    it('returns null for empty instructions', () => {
        expect(skillDescriptionFromInstructions('  \n\n ')).toBeNull();
    });
});
