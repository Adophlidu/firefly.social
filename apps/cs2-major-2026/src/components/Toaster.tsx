import { Toaster as Sonner } from 'sonner';

import SuccessIcon from '#/assets/circle-success.svg';
import ErrorIcon from '#/assets/failed.svg';
import LoadingIcon from '#/assets/loading-dot.svg';

type ToasterProps = React.ComponentProps<typeof Sonner>;

function Toaster({ ...props }: ToasterProps) {
    return (
        <Sonner
            theme="light"
            richColors={false}
            className="toaster group"
            icons={{
                error: <ErrorIcon className="size-5 text-[#ff3545]" width={20} height={20} />,
                success: <SuccessIcon className="size-5 text-[#3dc233]" width={20} height={20} />,
                loading: <LoadingIcon className="size-5 text-[#6b56d6]" width={20} height={20} />,
            }}
            position="top-center"
            toastOptions={{
                classNames: {
                    toast: 'group toast group-[.toaster]:bg-white group-[.toaster]:text-[#171717] group-[.toaster]:border group-[.toaster]:border-black/5 group-[.toaster]:shadow-[0_8px_32px_rgba(0,0,0,0.12)] text-sm font-medium',
                    description: 'group-[.toast]:text-[#767676]',
                    actionButton: 'group-[.toast]:bg-[#6b56d6] group-[.toast]:text-white',
                    cancelButton: 'group-[.toast]:bg-[#f5f5f5] group-[.toast]:text-[#767676]',
                },
            }}
            style={
                {
                    '--normal-bg': '#ffffff',
                    '--normal-text': '#171717',
                    '--normal-border': 'rgba(0, 0, 0, 0.05)',
                    '--border-radius': '12px',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
