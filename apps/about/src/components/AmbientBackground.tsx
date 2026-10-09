import { Box } from '#/styled-system/jsx/index.js';

/**
 * Decorative ambient layer for the hero: two drifting brand glows, a faint
 * masked grid, and a few twinkling spark dots. Purely visual — pointer events
 * are disabled so it never intercepts interaction.
 */
export function AmbientBackground() {
    return (
        <>
            {/* drifting glow — pink, top right */}
            <Box
                position="absolute"
                top="-12%"
                right="-6%"
                w="46vw"
                h="46vw"
                maxW="640px"
                maxH="640px"
                rounded="full"
                pointerEvents="none"
                filter="blur(20px)"
                animation="ff-drift 14s ease-in-out infinite"
                style={{
                    background: 'radial-gradient(circle, rgba(232,75,214,0.45) 0%, rgba(232,75,214,0) 65%)',
                }}
            />
            {/* drifting glow — purple, bottom left */}
            <Box
                position="absolute"
                bottom="-18%"
                left="-8%"
                w="42vw"
                h="42vw"
                maxW="560px"
                maxH="560px"
                rounded="full"
                pointerEvents="none"
                filter="blur(20px)"
                animation="ff-drift2 16s ease-in-out infinite"
                style={{
                    background: 'radial-gradient(circle, rgba(91,75,255,0.42) 0%, rgba(91,75,255,0) 66%)',
                }}
            />
            {/* masked grid */}
            <Box
                position="absolute"
                inset="0"
                pointerEvents="none"
                style={{
                    backgroundImage:
                        'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
                    backgroundSize: '46px 46px',
                    maskImage: 'radial-gradient(120% 100% at 70% 30%, #000 0%, transparent 75%)',
                    WebkitMaskImage: 'radial-gradient(120% 100% at 70% 30%, #000 0%, transparent 75%)',
                }}
            />
            {/* spark dots */}
            <Box
                position="absolute"
                top="22%"
                left="14%"
                w="7px"
                h="7px"
                pointerEvents="none"
                bg="accentPink"
                animation="ff-spark 3.2s ease-in-out infinite"
                style={{ boxShadow: '0 0 12px #e84bd6' }}
            />
            <Box
                position="absolute"
                top="64%"
                left="48%"
                w="6px"
                h="6px"
                pointerEvents="none"
                bg="accentPurple"
                animation="ff-spark 4.1s ease-in-out infinite 0.6s"
                style={{ boxShadow: '0 0 12px #7c6bff' }}
            />
            <Box
                position="absolute"
                top="38%"
                right="38%"
                w="5px"
                h="5px"
                pointerEvents="none"
                bg="accentPink"
                animation="ff-spark 3.7s ease-in-out infinite 1.1s"
                style={{ boxShadow: '0 0 10px #e84bd6' }}
            />
        </>
    );
}
