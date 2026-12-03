import { Fragment } from 'react';

/** Renders `backtick` spans in a plain-text sentence as <code>. */
export function InlineCode({ text }: { text: string }) {
    return (
        <>
            {text.split('`').map((part, index) =>
                index % 2 === 1 ? (
                    <code key={index} className="rounded bg-lightBg px-1 py-0.5 font-mono text-[0.85em] text-main">
                        {part}
                    </code>
                ) : (
                    <Fragment key={index}>{part}</Fragment>
                ),
            )}
        </>
    );
}
