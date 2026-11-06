import { chatCodeFontStack, type ChatPreferences, DEFAULT_CHAT_PREFERENCES } from '@dimensiondev/utils/chatPreferences';

/**
 * Paints saved appearance onto `<html>` before React hydrates. Defaults are left
 * unset so a visitor who never opened Appearance keeps the chat's shipped look.
 * Keep the attribute rules in step with `applyChatAppearance`.
 */
export const CHAT_APPEARANCE_INIT_SCRIPT = String.raw`try{(function(){var raw=localStorage.getItem('firefly-chat:preferences');if(!raw)return;var prefs=JSON.parse(raw);if(!prefs||typeof prefs!=='object')return;var root=document.documentElement;var fonts={inter:1,serif:1};var interfaceFont=fonts[prefs.interfaceFont]?prefs.interfaceFont:'';var responseFont=prefs.responseFont==='inter'||prefs.responseFont==='serif'?prefs.responseFont:(interfaceFont?'system':'');if(interfaceFont)root.setAttribute('data-chat-interface-font',interfaceFont);if(responseFont)root.setAttribute('data-chat-response-font',responseFont);if(prefs.transcriptTextSize==='small'||prefs.transcriptTextSize==='large')root.setAttribute('data-chat-text',prefs.transcriptTextSize);if(prefs.motion==='reduce'||prefs.motion==='full')root.setAttribute('data-chat-motion',prefs.motion);if(prefs.transcriptWidth==='narrow'||prefs.transcriptWidth==='wide')root.setAttribute('data-chat-width',prefs.transcriptWidth);if(prefs.codeFontSize==='13'||prefs.codeFontSize==='14'||prefs.codeFontSize==='16')root.setAttribute('data-chat-code-size',prefs.codeFontSize);var name=typeof prefs.codeFont==='string'?prefs.codeFont.trim().replace(/\s+/g,' '):'';if(name&&name.length<=64&&/^[\p{L}\p{N}][\p{L}\p{N} .+-]*$/u.test(name)){root.setAttribute('data-chat-code-font','custom');root.style.setProperty('--chat-code-font','"'+name+'", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace');}})()}catch(e){}`;

function setAttr(root: HTMLElement, name: string, value: string | null) {
    if (value) root.setAttribute(name, value);
    else root.removeAttribute(name);
}

/** Reflects `preferences` onto `root`. Values that match the shipped chat are removed. */
export function applyChatAppearance(preferences: ChatPreferences, root: HTMLElement) {
    setAttr(
        root,
        'data-chat-interface-font',
        preferences.interfaceFont === DEFAULT_CHAT_PREFERENCES.interfaceFont ? null : preferences.interfaceFont,
    );
    // A serif interface would otherwise leak into replies that asked for the system face.
    const responseExplicit =
        preferences.responseFont !== DEFAULT_CHAT_PREFERENCES.responseFont ||
        preferences.interfaceFont !== DEFAULT_CHAT_PREFERENCES.interfaceFont;
    setAttr(root, 'data-chat-response-font', responseExplicit ? preferences.responseFont : null);
    setAttr(
        root,
        'data-chat-text',
        preferences.transcriptTextSize === DEFAULT_CHAT_PREFERENCES.transcriptTextSize
            ? null
            : preferences.transcriptTextSize,
    );
    setAttr(
        root,
        'data-chat-motion',
        preferences.motion === DEFAULT_CHAT_PREFERENCES.motion ? null : preferences.motion,
    );
    setAttr(
        root,
        'data-chat-width',
        preferences.transcriptWidth === DEFAULT_CHAT_PREFERENCES.transcriptWidth ? null : preferences.transcriptWidth,
    );
    setAttr(
        root,
        'data-chat-code-size',
        preferences.codeFontSize === DEFAULT_CHAT_PREFERENCES.codeFontSize ? null : preferences.codeFontSize,
    );

    const stack = chatCodeFontStack(preferences.codeFont);
    if (stack) {
        root.setAttribute('data-chat-code-font', 'custom');
        root.style.setProperty('--chat-code-font', stack);
    } else {
        root.removeAttribute('data-chat-code-font');
        root.style.removeProperty('--chat-code-font');
    }
}
