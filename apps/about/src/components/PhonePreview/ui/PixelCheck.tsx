/** Smooth success mark shared by transaction and claim results. */
export function PixelCheck({ size = 64 }: { size?: number }) {
    return (
        <span
            aria-hidden
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                background: '#0cbb7520',
                color: '#36d99a',
                border: '1px solid #0cbb7540',
                fontSize: size * 0.48,
            }}
        >
            ✓
        </span>
    );
}
