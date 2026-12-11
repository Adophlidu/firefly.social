import type { ReactNode } from 'react';

export interface SnackbarErrorMessageProps {
    title: ReactNode;
    message: ReactNode;
}

export function SnackbarErrorMessage(props: SnackbarErrorMessageProps) {
    return (
        <div className="flex min-w-0 flex-col gap-1 break-words [overflow-wrap:anywhere]">
            <span className="font-medium">{props.title}</span>
            <span className="text-second font-normal">{props.message}</span>
        </div>
    );
}
