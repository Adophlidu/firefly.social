'use client';

import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { Toaster as Sonner } from 'sonner';

type ToasterProps = ComponentProps<typeof Sonner>;

function ToastIcon({ color, children }: { color: string; children: ReactNode }) {
    return (
        <svg viewBox="0 0 20 20" width={20} height={20} fill="none" style={{ color }} aria-hidden>
            <rect width="20" height="20" rx="10" fill="currentColor" />
            {children}
        </svg>
    );
}

const ICONS = {
    error: (
        <ToastIcon color="#ff3545">
            <path
                d="M14.1246 5.87598L5.875 14.1256M5.87503 5.87598L14.1246 14.1256"
                stroke="var(--stroke-color, white)"
                strokeWidth="1.6"
            />
        </ToastIcon>
    ),
    success: (
        <ToastIcon color="#3dc233">
            <path
                d="M15.0326 6.60922L8.60794 13.0338L4.96747 9.39337"
                stroke="var(--stroke-color, white)"
                strokeWidth="1.6"
            />
        </ToastIcon>
    ),
    loading: (
        <ToastIcon color="#6b56d6">
            <rect x="5" y="9" width="2" height="2" fill="var(--stroke-color, white)" />
            <rect x="9" y="9" width="2" height="2" fill="var(--stroke-color, white)" />
            <rect x="13" y="9" width="2" height="2" fill="var(--stroke-color, white)" />
        </ToastIcon>
    ),
};

// Plain CSS instead of Tailwind classes: packages/ui is the only package with Tailwind components.
const TOAST_CSS = `
[data-sonner-toast].campaign-toast { background: #fff; color: #171717; border: 1px solid rgba(0, 0, 0, 0.05); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12); font-size: 14px; font-weight: 500; }
[data-sonner-toast] .campaign-toast-description { color: #767676; }
.campaign-toast-action { background: #6b56d6 !important; color: #fff !important; }
.campaign-toast-cancel { background: #f5f5f5 !important; color: #767676 !important; }
`;

/** The light top-center sonner toaster every campaign microsite shares. */
export function Toaster(props: ToasterProps) {
    return (
        <>
            <style>{TOAST_CSS}</style>
            <Sonner
                theme="light"
                richColors={false}
                className="toaster group"
                icons={ICONS}
                position="top-center"
                toastOptions={{
                    classNames: {
                        toast: 'campaign-toast',
                        description: 'campaign-toast-description',
                        actionButton: 'campaign-toast-action',
                        cancelButton: 'campaign-toast-cancel',
                    },
                }}
                style={
                    {
                        '--normal-bg': '#ffffff',
                        '--normal-text': '#171717',
                        '--normal-border': 'rgba(0, 0, 0, 0.05)',
                        '--border-radius': '12px',
                    } as CSSProperties
                }
                {...props}
            />
        </>
    );
}
