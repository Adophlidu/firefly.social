import { useEffect, useRef, useState } from 'react';

import { Flex } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';

import { usePhoneApp } from '#/components/PhonePreview/state.js';

/** Transient success toast pinned near the top; animates in and out. */
export function Toast() {
    const { state } = usePhoneApp();
    const toast = state.toast;
    const [msg, setMsg] = useState<string | null>(toast);
    const [exiting, setExiting] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => {
        if (toast) {
            clearTimeout(timer.current);
            setMsg(toast);
            setExiting(false);
        } else if (msg) {
            setExiting(true);
            timer.current = setTimeout(() => setMsg(null), 260);
        }
        return () => clearTimeout(timer.current);
    }, [toast, msg]);

    if (!msg) return null;

    return (
        <Flex
            position="absolute"
            justify="center"
            style={{ top: 92, left: 0, right: 0, pointerEvents: 'none', zIndex: 40 }}
        >
            <Flex
                key={msg}
                align="center"
                gap="8px"
                animation={
                    exiting
                        ? 'ff-toast-out 0.24s cubic-bezier(0.4,0,1,1) both'
                        : 'ff-toast-in 0.42s cubic-bezier(0.34,1.56,0.64,1) both'
                }
                style={{
                    maxWidth: '86%',
                    padding: '10px 16px',
                    borderRadius: 999,
                    background: 'rgba(28,28,30,0.96)',
                    border: `1px solid ${C.green}`,
                    color: C.textMain,
                    fontSize: 13.5,
                    fontWeight: 600,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
                }}
            >
                {msg}
            </Flex>
        </Flex>
    );
}
