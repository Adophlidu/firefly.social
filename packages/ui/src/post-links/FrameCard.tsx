import { ActionType } from '@dimensiondev/enums';
import { useDetectOverflow } from '@dimensiondev/hooks/useDetectOverflow';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { cn } from '@dimensiondev/utils/cn';
import type { FrameButton, FrameInput, FrameV1 } from '@dimensiondev/workers-frame';
import { t } from '@lingui/core/macro';
import { type ComponentType, memo, type MouseEvent, type ReactNode, type SyntheticEvent, useRef } from 'react';

import { ClickableButton } from '#/ClickableButton.js';
import { FootnoteLink, type FootnoteLinkLinkProps } from '#/FootnoteLink.js';

export interface FrameCardProps {
    frame: FrameV1;
    /** Buttons and input are inert; used for the compose preview. */
    readonly?: boolean;
    /** A frame action is in flight — dims the hero and disables the buttons. */
    loading?: boolean;
    /** Swapped in when the hero image is missing or fails to load. */
    fallbackSrc?: string;
    onButtonClick?: (button: FrameButton, input?: string) => void | Promise<void>;
    className?: string;
    LinkComponent: ComponentType<FootnoteLinkLinkProps>;
}

interface FrameCardButtonProps {
    button: FrameButton;
    disabled?: boolean;
    onClick?: () => void;
}

function FrameCardButton({ button, disabled = false, onClick }: FrameCardButtonProps) {
    const [overflow, ref] = useDetectOverflow();

    return (
        <ClickableButton
            className={cn(
                'border-line text-main dark:bg-darkBottom box-border flex flex-1 items-center justify-center overflow-auto rounded-md border bg-white p-2 dark:text-white',
                { 'hover:bg-bg hover:cursor-pointer': !disabled },
            )}
            disabled={disabled}
            onClick={() => {
                if (!disabled) onClick?.();
            }}
            title={overflow ? button.text : undefined}
            aria-label={button.text}
        >
            <span className="truncate" ref={ref}>
                {button.text}
            </span>
            {[ActionType.PostRedirect, ActionType.Link].includes(button.action) ? (
                <ExternalLinkIcon className="text-second ml-1 shrink-0" width={18} height={18} />
            ) : null}
        </ClickableButton>
    );
}

interface FrameCardInputProps {
    input: FrameInput;
    inputRef: React.Ref<HTMLInputElement>;
}

function FrameCardInput({ input, inputRef }: FrameCardInputProps) {
    return (
        <input
            ref={inputRef}
            className="border-line dark:bg-darkBottom w-full rounded-md border bg-white px-2 py-1.5 dark:text-white"
            type="text"
            autoComplete="off"
            spellCheck="false"
            placeholder={input.label || t`Type something here...`}
            aria-label={input.label || t`Type something here...`}
        />
    );
}

/**
 * Presentational Farcaster Frame (V1) card for a timeline post — the hero
 * image, the optional text input, and up to four action buttons. The app owns
 * the frame state machine and the auth guard; it advances `frame` and toggles
 * `loading` in response to `onButtonClick`. See apps/web
 * `components/Frame/V1/Card.tsx` + `V1/Layout.tsx`.
 */
export const FrameCard = memo<FrameCardProps>(function FrameCard({
    frame,
    readonly = false,
    loading = false,
    fallbackSrc,
    onButtonClick,
    className,
    LinkComponent,
}) {
    const inputRef = useRef<HTMLInputElement>(null);

    const stop = (event: MouseEvent) => event.stopPropagation();
    const src = frame.image.url || fallbackSrc;

    const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
        if (!fallbackSrc || event.currentTarget.src.endsWith(fallbackSrc)) return;
        event.currentTarget.src = fallbackSrc;
    };

    let footnote: ReactNode = null;
    if (frame.url) footnote = <FootnoteLink href={frame.url} LinkComponent={LinkComponent} />;

    return (
        <div className={cn('mt-4 flex flex-col', className)} data-prevent-progress="true">
            <div className="border-line bg-bg w-full rounded-xl border p-2 text-sm" onClick={stop}>
                <div className="relative w-full">
                    {loading ? (
                        <div className="shadow-primary dark:bg-bg absolute inset-0 z-10 overflow-hidden rounded-xl bg-white backdrop-blur-sm" />
                    ) : null}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        className="w-full rounded-xl object-cover"
                        style={{ aspectRatio: frame.aspectRatio ? frame.aspectRatio.replace(':', ' / ') : '2 / 1' }}
                        src={src}
                        alt={frame.image.alt ?? frame.title}
                        width={frame.image.width}
                        height={frame.image.height}
                        loading="lazy"
                        onError={handleError}
                    />
                </div>
                {frame.input ? (
                    <div className="mt-2 flex">
                        <FrameCardInput input={frame.input} inputRef={inputRef} />
                    </div>
                ) : null}
                {frame.buttons.length ? (
                    <div className="mt-2 flex gap-2">
                        {frame.buttons.map((button) => (
                            <FrameCardButton
                                key={button.index}
                                button={button}
                                disabled={loading || readonly}
                                onClick={async () => {
                                    if (readonly || loading) return;
                                    const inputText = inputRef.current?.value;
                                    if (inputRef.current) inputRef.current.value = '';
                                    await onButtonClick?.(button, inputText);
                                }}
                            />
                        ))}
                    </div>
                ) : null}
            </div>
            {footnote}
        </div>
    );
});
