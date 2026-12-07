/**
 * Every folder in apps/campaigns/src/app is one campaign, deleted when the campaign is over. A
 * campaign may import its own folder, `#/shared/*` and packages, never another campaign, or the
 * delete breaks whoever borrowed from it. Shared code never imports a campaign.
 */
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const APP_DIR = resolve(import.meta.dirname, '../apps/campaigns/src/app');

const campaigns = readdirSync(APP_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'api')
    .map((entry) => entry.name);

function restrict(files, regex, message) {
    return {
        files,
        rules: { 'no-restricted-imports': ['error', { patterns: [{ regex, message }] }] },
    };
}

/** @type {import('eslint').Linter.Config[]} */
export const campaignBoundaryConfigs = [
    restrict(
        ['apps/campaigns/src/shared/**/*.{ts,tsx}'],
        '^#/app/',
        'Shared code must not import a campaign: the campaign folder is deleted when it ends.',
    ),
    ...campaigns.map((name) =>
        restrict(
            [`apps/campaigns/src/app/${name}/**/*.{ts,tsx}`],
            `^#/app/(?!${name}/)`,
            'A campaign must not import another campaign. Move shared code to #/shared or @dimensiondev/campaign.',
        ),
    ),
];
