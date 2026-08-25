'use client';

import CssIcon from '@dimensiondev/assets/file-types/file_type_css.svg';
import GoIcon from '@dimensiondev/assets/file-types/file_type_go.svg';
import HtmlIcon from '@dimensiondev/assets/file-types/file_type_html.svg';
import JavaScriptIcon from '@dimensiondev/assets/file-types/file_type_js.svg';
import JsonIcon from '@dimensiondev/assets/file-types/file_type_json.svg';
import MarkdownIcon from '@dimensiondev/assets/file-types/file_type_markdown.svg';
import PythonIcon from '@dimensiondev/assets/file-types/file_type_python.svg';
import RustIcon from '@dimensiondev/assets/file-types/file_type_rust.svg';
import ScssIcon from '@dimensiondev/assets/file-types/file_type_scss.svg';
import ShellIcon from '@dimensiondev/assets/file-types/file_type_shell.svg';
import SqlIcon from '@dimensiondev/assets/file-types/file_type_sql.svg';
import TextIcon from '@dimensiondev/assets/file-types/file_type_text.svg';
import TypeScriptIcon from '@dimensiondev/assets/file-types/file_type_typescript.svg';
import XmlIcon from '@dimensiondev/assets/file-types/file_type_xml.svg';
import YamlIcon from '@dimensiondev/assets/file-types/file_type_yaml.svg';
import { type ComponentType, memo, type SVGProps } from 'react';

import css from '#/LanguageIcon.module.css';

interface LanguageIconProps {
    language: string;
    size?: number;
}

type SvgIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** highlight.js language ids that have a dedicated VS Code file-type mark. */
export const LANGUAGE_ICON_LANGUAGES = [
    'typescript',
    'javascript',
    'python',
    'rust',
    'go',
    'css',
    'scss',
    'html',
    'xml',
    'json',
    'markdown',
    'bash',
    'sql',
    'yaml',
    'plaintext',
] as const;

export type LanguageIconLanguage = (typeof LANGUAGE_ICON_LANGUAGES)[number];

/** VS Code Icons (MIT) file-type marks, keyed by highlight.js language id. */
const ICON_BY_LANGUAGE: Record<LanguageIconLanguage, SvgIcon> = {
    typescript: TypeScriptIcon,
    javascript: JavaScriptIcon,
    python: PythonIcon,
    rust: RustIcon,
    go: GoIcon,
    css: CssIcon,
    scss: ScssIcon,
    html: HtmlIcon,
    xml: XmlIcon,
    json: JsonIcon,
    markdown: MarkdownIcon,
    bash: ShellIcon,
    sql: SqlIcon,
    yaml: YamlIcon,
    plaintext: TextIcon,
};

/** File-type icon for a highlight.js language id. Unknown types use the text glyph. */
export const LanguageIcon = memo(function LanguageIcon({ language, size = 14 }: LanguageIconProps) {
    const Icon = ICON_BY_LANGUAGE[language as LanguageIconLanguage] ?? TextIcon;
    return <Icon className={css.icon} width={size} height={size} aria-hidden />;
});
