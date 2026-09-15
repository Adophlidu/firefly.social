// Validates the shared coding-agent configuration (AGENTS.md files, docs/, .agents/skills, .claude, .codex).
// Run locally with `node .github/scripts/validate-agent-config.mjs`; the code-checks job in ci.yml runs it on every push.
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SKILLS_DIR = '.agents/skills';
const MAX_DESCRIPTION_CHARS = 250;
const MAX_ROOT_LINES = 150;
const MAX_NESTED_AGENTS_LINES = 60;

// Harness-specific identifiers that must not appear in shared skills. Each entry is a regex source.
const NON_PORTABLE = [
    'mcp__[a-z]',
    'subagent_type',
    'AskUserQuestion',
    'TaskCreate',
    'KillShell',
    'BashOutput',
    'ToolSearch',
    'TeamCreate',
    'superpowers:',
    '\\.claude/commands',
];
// Skills that were removed; a reference to one is a stale pointer.
const REMOVED_SKILLS = [
    'group-think',
    'retrospective',
    'pr-daily-report',
    'vercel-react-best-practices',
    'ff-task',
    'ff-testgen',
];

const errors = [];
const fail = (file, message) => errors.push(`${file}: ${message}`);

function read(rel) {
    return readFileSync(path.join(repoRoot, rel), 'utf-8');
}

function parseFrontmatter(text) {
    const match = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!match) return null;
    const fields = {};
    let current = null;
    for (const line of match[1].split('\n')) {
        const field = line.match(/^([a-zA-Z-]+):\s*(.*)$/);
        if (field) {
            current = field[1];
            fields[current] = field[2].replace(/^[>|]-?$/, '').trim();
        } else if (current && /^\s+\S/.test(line)) {
            fields[current] = `${fields[current]} ${line.trim()}`.trim();
        }
    }
    return fields;
}

function checkLinks(rel, source) {
    const dir = path.dirname(path.join(repoRoot, rel));
    const text = source.replace(/```[\s\S]*?```/g, ''); // ignore code blocks
    // Markdown links to local files: [text](references/foo.md) or [text](../docs/foo.md#anchor)
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        const file = target.split('#')[0];
        if (!existsSync(path.resolve(dir, file))) fail(rel, `broken link ${target}`);
    }
    // Backticked repo paths we rely on: `docs/x.md`, `.agents/skills/x/SKILL.md`, `apps/x/AGENTS.md`, `rules/x.mjs` ...
    const pathPattern =
        /`((?:docs|\.agents|\.github|apps|packages|workers|e2e|rules)\/[^`\s*<>]+\.(?:md|mjs|ts|tsx|yml|yaml|json|sh))`/g;
    for (const [, target] of text.matchAll(pathPattern)) {
        if (/[*{}[\]<>]/.test(target)) continue; // glob or placeholder, not a concrete path
        if (!existsSync(path.join(repoRoot, target))) fail(rel, `references missing file ${target}`);
    }
}

function walkMarkdown(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) return [];
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walkMarkdown(full) : entry.name.endsWith('.md') ? [full] : [];
    });
}

function checkSkill(name) {
    const rel = `${SKILLS_DIR}/${name}/SKILL.md`;
    if (!existsSync(path.join(repoRoot, rel))) return fail(`${SKILLS_DIR}/${name}`, 'missing SKILL.md');
    const text = read(rel);
    const fm = parseFrontmatter(text);
    if (!fm) return fail(rel, 'missing frontmatter');
    if (fm.name !== name) fail(rel, `frontmatter name "${fm.name}" does not match directory "${name}"`);
    if (!fm.description) fail(rel, 'missing description');
    else if (fm.description.length > MAX_DESCRIPTION_CHARS) {
        fail(
            rel,
            `description is ${fm.description.length} chars (max ${MAX_DESCRIPTION_CHARS}); move detail into the body`,
        );
    }
    const lines = text.split('\n').length;
    if (lines > MAX_ROOT_LINES) fail(rel, `${lines} lines (max ${MAX_ROOT_LINES}); move detail into references/`);
    if (/[\u4e00-\u9fff]/.test(fm.description)) fail(rel, 'description must be English only');

    for (const file of walkMarkdown(path.join(repoRoot, SKILLS_DIR, name))) {
        const fileRel = path.relative(repoRoot, file);
        const content = readFileSync(file, 'utf-8');
        checkLinks(fileRel, content);
        for (const pattern of NON_PORTABLE) {
            const hit = content.match(new RegExp(pattern));
            if (hit) fail(fileRel, `non-portable reference "${hit[0]}"; describe the step in harness-neutral terms`);
        }
        for (const removed of REMOVED_SKILLS) {
            if (content.includes(`\`${removed}\``)) fail(fileRel, `references removed skill ${removed}`);
        }
    }
}

// 1. AGENTS.md is the instruction file; CLAUDE.md only imports it. Same for every nested pair.
const agentsFiles = walkMarkdown(repoRoot)
    .map((f) => path.relative(repoRoot, f))
    .filter((rel) => path.basename(rel) === 'AGENTS.md');
for (const rel of agentsFiles) {
    const text = read(rel);
    checkLinks(rel, text);
    const claude = path.join(path.dirname(rel), 'CLAUDE.md');
    if (!existsSync(path.join(repoRoot, claude))) {
        fail(claude, 'missing; every AGENTS.md needs a sibling CLAUDE.md containing "@AGENTS.md"');
    } else if (read(claude).trim() !== '@AGENTS.md') {
        fail(claude, 'must contain only "@AGENTS.md"; edit AGENTS.md instead');
    }
    if (rel !== 'AGENTS.md') {
        const own = text.replace(/<!-- BEGIN:nextjs-agent-rules -->[\s\S]*?<!-- END:nextjs-agent-rules -->/g, '');
        const lines = own.trim().split('\n').length;
        if (lines > MAX_NESTED_AGENTS_LINES) {
            fail(rel, `${lines} lines (max ${MAX_NESTED_AGENTS_LINES}); nested guides stay short, put detail in docs/`);
        }
    }
}
if (!agentsFiles.includes('AGENTS.md')) fail('AGENTS.md', 'missing');
for (const rel of [
    'README.md',
    'CONTEXT.md',
    ...readdirSync(path.join(repoRoot, 'docs'))
        .filter((f) => f.endsWith('.md'))
        .map((f) => `docs/${f}`),
]) {
    checkLinks(rel, read(rel));
}

// 2. Skills live in .agents/skills; .claude/skills points at them.
const claudeSkills = path.join(repoRoot, '.claude/skills');
if (!existsSync(claudeSkills) || !lstatSync(claudeSkills).isSymbolicLink()) {
    fail('.claude/skills', `must be a symlink to ../${SKILLS_DIR}`);
} else if (readlinkSync(claudeSkills) !== `../${SKILLS_DIR}`) {
    fail('.claude/skills', `symlink points at ${readlinkSync(claudeSkills)}, expected ../${SKILLS_DIR}`);
}
if (existsSync(path.join(repoRoot, '.claude/commands'))) {
    fail(
        '.claude/commands',
        'Claude-only commands are not shared with other agents; convert to a skill in .agents/skills',
    );
}

// 3. Every skill has valid frontmatter, a short description and no broken references.
for (const entry of readdirSync(path.join(repoRoot, SKILLS_DIR), { withFileTypes: true })) {
    if (entry.isDirectory()) checkSkill(entry.name);
}

// 4. Shared hooks stay in sync between Claude Code and Codex.
const claudeHooks = JSON.parse(read('.claude/settings.json')).hooks;
const codexHooks = JSON.parse(read('.codex/hooks.json')).hooks;
if (JSON.stringify(claudeHooks) !== JSON.stringify(codexHooks)) {
    fail('.codex/hooks.json', 'hooks differ from .claude/settings.json; keep the two identical');
}

// 5. docs/architecture.md's package layer map matches the ESLint rule and covers every workspace package.
const rule = await import(pathToFileURL(path.join(repoRoot, 'rules/eslint-package-layer-boundaries.mjs')).href);
const layerBlock = read('docs/architecture.md').match(/## Workspace Package Layers\n+```\n([\s\S]*?)```/)?.[1] ?? '';
const documentedUnder = (title) => {
    const m = layerBlock.match(new RegExp(`${title}[^\\n]*\\n([\\s\\S]*?)(?:\\n\\n|$)`));
    return m ? [...m[1].matchAll(/@dimensiondev\/[a-z0-9-]+/g)].map((x) => x[0]) : [];
};
const layers = [
    ['Base', 'Base', rule.LAYER_BASE_PACKAGES],
    ['Layer 0', 'Layer 0', rule.LAYER_0_PACKAGES],
    ['Layer 1', 'Layer 1 \\(', rule.LAYER_1_PACKAGES],
    ['Layer 1.5', 'Layer 1\\.5', rule.LAYER_1_5_PACKAGES],
];
for (const [label, title, packages] of layers) {
    const documented = documentedUnder(title);
    for (const pkg of packages) {
        if (!documented.includes(pkg))
            fail('docs/architecture.md', `${pkg} is in the ESLint rule's ${label} list but not in the doc`);
    }
    for (const pkg of documented) {
        if (!packages.includes(pkg)) {
            fail(
                'docs/architecture.md',
                `${pkg} is listed under ${label} but not in rules/eslint-package-layer-boundaries.mjs`,
            );
        }
    }
}
const inRule = new Set(layers.flatMap(([, , packages]) => packages));
for (const entry of readdirSync(path.join(repoRoot, 'packages'), { withFileTypes: true })) {
    const pkgJson = path.join(repoRoot, 'packages', entry.name, 'package.json');
    if (!entry.isDirectory() || !existsSync(pkgJson)) continue;
    const name = JSON.parse(readFileSync(pkgJson, 'utf-8')).name;
    const short = name.replace('@dimensiondev/', '');
    if (!inRule.has(name) && !new RegExp(`(^|[\\s,/])${short}([\\s,]|$)`, 'm').test(layerBlock)) {
        fail('docs/architecture.md', `${name} is neither in the ESLint layer rule nor listed as unassigned in the doc`);
    }
}

// 6. Every app has a nested guide the root AGENTS.md table points at, and every CI check is documented.
for (const entry of readdirSync(path.join(repoRoot, 'apps'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (!existsSync(path.join(repoRoot, 'apps', entry.name, 'AGENTS.md'))) {
        fail(`apps/${entry.name}/AGENTS.md`, 'missing; every app gets a nested guide');
    }
    if (!read('AGENTS.md').includes(`apps/${entry.name}`)) {
        fail('AGENTS.md', `does not mention apps/${entry.name}; add it to the directory table`);
    }
}
const ciFixes = read('.agents/skills/monitor-pr-ci/references/ci-fixes.md');
// Workflows that run on branches but are not PR checks (bots and deploys).
const NON_CHECK_WORKFLOWS = [
    'maintenance.yml',
    'deploy-workers.yml',
    'publish-packages.yml',
    'create-released-pull-request.yml',
    'agent-docs-audit-reminder.yml',
];
for (const wf of readdirSync(path.join(repoRoot, '.github/workflows'))) {
    if (NON_CHECK_WORKFLOWS.includes(wf)) continue;
    const text = read(`.github/workflows/${wf}`);
    const jobsAt = text.indexOf('\njobs:');
    if (jobsAt === -1) continue;
    const jobs = text.slice(jobsAt);
    for (const [, id, body] of jobs.matchAll(
        /^ {4}([a-z][a-z0-9-]*):\s*\n([\s\S]*?)(?=^ {4}[a-z][a-z0-9-]*:\s*$|(?![\s\S]))/gm,
    )) {
        const check = body.match(/^ {8}name:\s*(.+)$/m)?.[1].trim() ?? id;
        if (!ciFixes.includes(`\`${check}\``)) {
            fail(
                '.agents/skills/monitor-pr-ci/references/ci-fixes.md',
                `CI check "${check}" from ${wf} is not in the check table`,
            );
        }
    }
}

// 7. Commands and ports the docs advertise exist in the tree.
const rootScripts = Object.keys(JSON.parse(read('package.json')).scripts);
const workspaceScripts = new Map();
for (const dir of ['apps', 'packages', 'workers']) {
    for (const entry of readdirSync(path.join(repoRoot, dir), { withFileTypes: true })) {
        const pkgJson = path.join(repoRoot, dir, entry.name, 'package.json');
        if (!entry.isDirectory() || !existsSync(pkgJson)) continue;
        const pkg = JSON.parse(readFileSync(pkgJson, 'utf-8'));
        workspaceScripts.set(pkg.name, { dir: `${dir}/${entry.name}`, scripts: pkg.scripts ?? {} });
    }
}
const commandDocs = ['AGENTS.md', 'README.md', ...agentsFiles.filter((f) => f !== 'AGENTS.md')];
for (const rel of commandDocs) {
    const text = read(rel);
    for (const [, name] of text.matchAll(
        /(?:`|^)pnpm (?!--filter|-r\b|dlx|install|exec|add|up\b|why|ls|run\b)([a-z][a-z0-9:-]*)/gm,
    )) {
        if (!rootScripts.includes(name))
            fail(rel, `mentions \`pnpm ${name}\` but the root package.json has no such script`);
    }
    for (const [, pkg, script] of text.matchAll(
        /\bpnpm --filter (@dimensiondev\/[a-z0-9-]+) (?!exec\b)([a-z][a-z0-9:-]*)/g,
    )) {
        const ws = workspaceScripts.get(pkg);
        if (!ws) fail(rel, `mentions workspace ${pkg}, which does not exist`);
        else if (!ws.scripts[script])
            fail(
                rel,
                `mentions \`pnpm --filter ${pkg} ${script}\` but ${ws.dir}/package.json has no \`${script}\` script`,
            );
    }
}
// Dev ports: every ":<port>" next to an app name in the root AGENTS.md must match that app's dev script.
const portClaims = [...read('AGENTS.md').matchAll(/\b(web|wallet|chat|dm) :(\d{4})\b/g)];
for (const [, app, port] of portClaims) {
    const ws = workspaceScripts.get(`@dimensiondev/firefly-${app}`);
    const dev = ws?.scripts.dev ?? '';
    const actual = dev.match(/(?:--port|-p) (\d{4})/)?.[1] ?? (dev.startsWith('next dev') ? '3000' : null);
    if (actual && actual !== port) fail('AGENTS.md', `says ${app} runs on :${port} but its dev script uses :${actual}`);
}

if (errors.length) {
    console.error(`Agent config validation failed (${errors.length}):\n${errors.map((e) => `  - ${e}`).join('\n')}`);
    process.exit(1);
}
console.log('Agent config OK');
