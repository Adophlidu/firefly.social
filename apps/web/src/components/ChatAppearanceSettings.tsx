'use client';

import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import {
    CHAT_DEFAULT_CODE_FONT_STACK,
    type ChatCodeFontSize,
    chatCodeFontStack,
    type ChatFont,
    type ChatMotion,
    type ChatTranscriptTextSize,
    type ChatTranscriptWidth,
    sanitizeChatCodeFont,
    writeChatPreferences,
} from '@dimensiondev/utils/chatPreferences';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useState } from 'react';

import { ChatSettingsPanel } from '#/components/ChatSettingsPanel.js';
import { ChatSettingsRow } from '#/components/ChatSettingsRow.js';
import { SettingsSelect } from '#/components/ChatSettingsSelect.js';

const CODE_FONT_SIZES = ['12', '13', '14', '16'] as const satisfies readonly ChatCodeFontSize[];

function fontOptions(): Array<{ value: ChatFont; label: ReactNode }> {
    return [
        { value: 'system', label: <Trans>System</Trans> },
        { value: 'inter', label: <Trans>Inter</Trans> },
        { value: 'serif', label: <Trans>Serif</Trans> },
    ];
}

const CodeSample = memo(function CodeSample({ fontFamily, fontSize }: { fontFamily: string; fontSize: string }) {
    return (
        <pre
            aria-hidden
            className="mb-2 overflow-hidden rounded-xl border border-line bg-lightBg px-4 py-3 text-main"
            style={{ fontFamily, fontSize, lineHeight: 1.6 }}
        >
            <span className="text-third">1 </span>
            <span className="text-highlight">function</span>
            {' greet(name: string) {'}
            {'\n'}
            <span className="text-third">2 </span>
            <span className="text-success">return</span>
            {' "Hello, " + name + "!";'}
            {'\n'}
            <span className="text-third">3 </span>
            {'}'}
        </pre>
    );
});

const CodeFontField = memo(function CodeFontField({ value }: { value: string }) {
    const { t } = useLingui();
    const [draft, setDraft] = useState(value);

    useEffect(() => {
        // A stored name is trimmed, so keep a trailing space the user is still typing.
        setDraft((current) => (sanitizeChatCodeFont(current) === value ? current : value));
    }, [value]);

    const commit = (next: string) => {
        const sanitized = sanitizeChatCodeFont(next);
        if (sanitized !== value) writeChatPreferences({ codeFont: sanitized });
        return sanitized;
    };

    return (
        <input
            type="text"
            aria-label={t`Code font`}
            placeholder={t`e.g. JetBrains Mono`}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={draft}
            className="h-8 w-48 rounded-lg border border-main/40 bg-transparent px-3 text-base text-main outline-none placeholder:text-third focus-visible:ring-2 focus-visible:ring-highlight md:text-medium"
            onChange={(event) => {
                const next = event.target.value;
                setDraft(next);
                const sanitized = sanitizeChatCodeFont(next);
                if (next.trim() === '' || sanitized === next.trim().replace(/\s+/g, ' ')) commit(next);
            }}
            onBlur={() => setDraft(commit(draft))}
        />
    );
});

/** Fonts, text size, motion and the conversation column. Saved on this device and read by the chat frame. */
export const ChatAppearanceSettings = memo(function ChatAppearanceSettings() {
    const { t } = useLingui();
    const preferences = useChatPreferences();
    const codeSizeLabel = (size: ChatCodeFontSize) => (size === '12' ? <Trans>Default · 12 px</Trans> : `${size} px`);

    return (
        <ChatSettingsPanel footer={<Trans>Chat preferences are saved on this device.</Trans>}>
            <h3 className="text-base font-bold text-main">
                <Trans>Appearance</Trans>
            </h3>
            <div className="flex flex-col divide-y divide-line">
                <ChatSettingsRow
                    label={<Trans>Interface font</Trans>}
                    description={<Trans>Menus, the composer, and your messages.</Trans>}
                >
                    <SettingsSelect<ChatFont>
                        label={t`Interface font`}
                        value={preferences.interfaceFont}
                        options={fontOptions()}
                        onChange={(interfaceFont) => writeChatPreferences({ interfaceFont })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Response font</Trans>} description={<Trans>Assistant replies.</Trans>}>
                    <SettingsSelect<ChatFont>
                        label={t`Response font`}
                        value={preferences.responseFont}
                        options={fontOptions()}
                        onChange={(responseFont) => writeChatPreferences({ responseFont })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Transcript text size</Trans>}>
                    <SettingsSelect<ChatTranscriptTextSize>
                        label={t`Transcript text size`}
                        value={preferences.transcriptTextSize}
                        options={[
                            { value: 'small', label: <Trans>Small</Trans> },
                            { value: 'medium', label: <Trans>Medium</Trans> },
                            { value: 'large', label: <Trans>Large</Trans> },
                        ]}
                        onChange={(transcriptTextSize) => writeChatPreferences({ transcriptTextSize })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Motion</Trans>}>
                    <SettingsSelect<ChatMotion>
                        label={t`Motion`}
                        value={preferences.motion}
                        options={[
                            {
                                value: 'system',
                                label: <Trans>System</Trans>,
                                description: <Trans>Follow this device.</Trans>,
                            },
                            {
                                value: 'reduce',
                                label: <Trans>Reduced</Trans>,
                                description: <Trans>Keep motion to a minimum.</Trans>,
                            },
                            {
                                value: 'full',
                                label: (
                                    <Trans id="chat-motion-full" comment="Appearance: play chat animations">
                                        Full
                                    </Trans>
                                ),
                                description: <Trans>Play animations.</Trans>,
                            },
                        ]}
                        onChange={(motion) => writeChatPreferences({ motion })}
                    />
                </ChatSettingsRow>
            </div>

            <h3 className="mb-3 mt-8 text-base font-bold text-main">
                <Trans comment="Appearance section for code blocks in chat replies">Code</Trans>
            </h3>
            <CodeSample
                fontFamily={chatCodeFontStack(preferences.codeFont) ?? CHAT_DEFAULT_CODE_FONT_STACK}
                fontSize={`${preferences.codeFontSize}px`}
            />
            <div className="flex flex-col divide-y divide-line">
                <ChatSettingsRow
                    label={<Trans>Code font</Trans>}
                    description={<Trans>A monospace font installed on this device.</Trans>}
                >
                    <CodeFontField value={preferences.codeFont} />
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Code font size</Trans>}>
                    <SettingsSelect<ChatCodeFontSize>
                        label={t`Code font size`}
                        value={preferences.codeFontSize}
                        options={CODE_FONT_SIZES.map((size) => ({ value: size, label: codeSizeLabel(size) }))}
                        onChange={(codeFontSize) => writeChatPreferences({ codeFontSize })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Transcript width</Trans>}
                    description={<Trans>Width of the conversation column.</Trans>}
                >
                    <SettingsSelect<ChatTranscriptWidth>
                        label={t`Transcript width`}
                        value={preferences.transcriptWidth}
                        options={[
                            { value: 'narrow', label: <Trans>Narrow</Trans> },
                            { value: 'default', label: <Trans>Default</Trans> },
                            { value: 'wide', label: <Trans>Wide</Trans> },
                        ]}
                        onChange={(transcriptWidth) => writeChatPreferences({ transcriptWidth })}
                    />
                </ChatSettingsRow>
            </div>
        </ChatSettingsPanel>
    );
});
