import type { ReactNode } from 'react';

export interface SnackbarErrorMessageProps {
    title: ReactNode;
    message: ReactNode;
}

export function SnackbarErrorMessage(props: SnackbarErrorMessageProps) {
    return (
        <div className="flex flex-col gap-1">
            <span className="font-medium">{props.title}</span>
            <span className="text-second font-normal">{props.message}</span>
        </div>
    );
}
