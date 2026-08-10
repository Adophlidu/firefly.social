import type { ReactNode } from 'react';

export interface SnackbarErrorMessageProps {
    title: ReactNode;
    message: ReactNode;
}

export function SnackbarErrorMessage(props: SnackbarErrorMessageProps) {
    return (
        <div>
            <span className="font-bold">{props.title}</span>
            <br />
            {props.message}
        </div>
    );
}
