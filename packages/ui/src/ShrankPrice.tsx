export function ShrankPrice({ shrank }: { shrank: string }) {
    if (!shrank.includes('{')) return shrank;
    const parts = shrank.match(/^(.+){(\d+)}(.+)$/);
    if (!parts) return shrank;
    return (
        <>
            {parts[1]}
            <sub className="text-[0.66em]">{parts[2]}</sub>
            {parts[3]}
        </>
    );
}
