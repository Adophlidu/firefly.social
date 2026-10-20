import BskyLogo from '@dimensiondev/assets/bsky-logo.svg';
import CloudBigIcon from '@dimensiondev/assets/cloud-big.svg';
import CloudMediumIcon from '@dimensiondev/assets/cloud-medium.svg';
import CloudSmallIcon from '@dimensiondev/assets/cloud-small.svg';
import CupIcon from '@dimensiondev/assets/cup.svg';
import FarcasterLogo from '@dimensiondev/assets/farcaster-logo.svg';
import HouseIcon from '@dimensiondev/assets/house.svg';
import LensLogo from '@dimensiondev/assets/lens-logo.svg';
import SmallLogo from '@dimensiondev/assets/logo-small.svg';
import SignupBg from '@dimensiondev/assets/signup-bg.svg';
import TwitterLogo from '@dimensiondev/assets/x-logo.svg';
import { SignupStep, Source } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { AnimatePresence, motion, MotionConfig, type Transition } from 'framer-motion';
import type { CSSProperties, PropsWithChildren, ReactNode } from 'react';

import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';

type PageBackgroundProps = PropsWithChildren<{
    step: SignupStep;
}>;

type CloudPosition = Pick<CSSProperties, 'left' | 'right' | 'top' | 'bottom'>;

const WELCOME_CLOUDS: Record<'small' | 'medium', CloudPosition> = {
    small: { right: '14.69%', bottom: '17.5%' },
    medium: { left: '3.54%', top: '7.96%' },
};
const STEP_CLOUDS: Record<'small' | 'medium', CloudPosition> = {
    small: { right: '16.18%', bottom: '40.37%' },
    medium: { left: '4.61%', top: '30%' },
};

const SOFT_SPRING: Transition = { type: 'spring', stiffness: 60, damping: 18, mass: 1 };

interface DriftingCloudProps {
    className: string;
    position: CloudPosition;
    /** horizontal drift, in % of the cloud's own width */
    drift: number;
    duration: number;
    children: ReactNode;
}

function DriftingCloud({ className, position, drift, duration, children }: DriftingCloudProps) {
    return (
        <motion.div
            className={cn('absolute', className)}
            initial={false}
            style={position}
            animate={position}
            transition={SOFT_SPRING}
        >
            <motion.div
                animate={{ x: ['0%', `${drift}%`], y: ['0%', '-6%'] }}
                transition={{ duration, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
            >
                {children}
            </motion.div>
        </motion.div>
    );
}

interface FloatingProps {
    /** position and size, in % of the ground scene */
    className: string;
    duration?: number;
    delay?: number;
    children: ReactNode;
}

function Floating({ className, duration = 2.6, delay = 0, children }: FloatingProps) {
    return (
        <motion.div
            className={cn('absolute bottom-0 aspect-square', className)}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        >
            <motion.div
                className="size-full"
                animate={{ y: ['0%', '-28%'], rotate: [-4, 4] }}
                transition={{ duration, delay, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
            >
                {children}
            </motion.div>
        </motion.div>
    );
}

export function PageBackground({ step, children }: PageBackgroundProps) {
    const profileAll = useCurrentProfilesAll();
    const isWelcome = step === SignupStep.Welcome;
    const clouds = isWelcome ? WELCOME_CLOUDS : STEP_CLOUDS;

    return (
        <MotionConfig reducedMotion="user">
            <div
                className={cn(
                    'signup-background no-scrollbar light relative h-dvh w-full overflow-hidden bg-[#FFF3EB]',
                    isWelcome
                        ? 'text-[#FFE5D4] [--cloud-main-color:#FFCEAD]'
                        : 'text-[#DEE8FC] [--cloud-main-color:#C0D3FA]',
                )}
            >
                <motion.div
                    className="absolute inset-0 bg-[linear-gradient(180deg,#5E69FF_0%,#79AAFF_45.81%,#9EFFFF_100%)]"
                    initial={false}
                    animate={{ opacity: isWelcome ? 0 : 1 }}
                    transition={{ duration: 0.8, ease: 'easeInOut' }}
                />
                <AnimatePresence>
                    {isWelcome ? null : (
                        <motion.div
                            className="absolute left-4 top-4 z-1 w-[clamp(96px,8.8vw,169px)] md:left-[2.26%] md:top-[1.85%]"
                            initial={{ opacity: 0, y: -12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                        >
                            <SmallLogo className="h-auto w-full" />
                        </motion.div>
                    )}
                </AnimatePresence>
                <DriftingCloud
                    className="right-0 top-[5.37%] w-[clamp(220px,43.75vw,840px)]"
                    position={{}}
                    drift={-4}
                    duration={11}
                >
                    <CloudBigIcon className="h-auto w-full" />
                </DriftingCloud>
                <DriftingCloud
                    className="w-[clamp(140px,22.08vw,425px)]"
                    position={clouds.medium}
                    drift={10}
                    duration={8}
                >
                    <CloudMediumIcon className="h-auto w-full" />
                </DriftingCloud>
                <DriftingCloud
                    className="w-[clamp(140px,22.08vw,425px)]"
                    position={clouds.small}
                    drift={-12}
                    duration={9.5}
                >
                    <CloudSmallIcon className="h-auto w-full" />
                </DriftingCloud>
                {/* narrow screens keep a minimum scene width and crop its sides, so the pixel art stays legible */}
                <div className="absolute bottom-0 left-1/2 w-[max(100%,540px)] -translate-x-1/2">
                    <AnimatePresence>
                        {isWelcome ? null : (
                            <motion.div
                                className="relative aspect-[1920/404] w-full"
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <SignupBg className="absolute inset-0 size-full" />
                                <AnimatePresence>
                                    {profileAll[Source.Lens] ? (
                                        <Floating key="lens" className="left-[80.6%] mb-[11.2%] w-[3%]" duration={2.8}>
                                            <LensLogo className="size-full" />
                                        </Floating>
                                    ) : null}
                                    {profileAll[Source.Farcaster] ? (
                                        <Floating
                                            key="farcaster"
                                            className="left-[76.6%] mb-[2.5%] w-[3%]"
                                            duration={2.2}
                                            delay={0.5}
                                        >
                                            <FarcasterLogo className="size-full" />
                                        </Floating>
                                    ) : null}
                                    {profileAll[Source.Twitter] ? (
                                        <Floating
                                            key="twitter"
                                            className="left-[49%] mb-[4%] w-[4%]"
                                            duration={3.2}
                                            delay={0.3}
                                        >
                                            <TwitterLogo className="size-full" />
                                        </Floating>
                                    ) : null}
                                    {profileAll[Source.Bsky] ? (
                                        <Floating key="bsky" className="left-[20%] mb-[7.6%] w-[3%]" delay={0.8}>
                                            <BskyLogo className="size-full" />
                                        </Floating>
                                    ) : null}
                                </AnimatePresence>
                                <CupIcon className="absolute bottom-0 left-[22.8%] mb-[2%] h-auto w-[7.5%]" />
                                <HouseIcon className="absolute bottom-0 left-[47.2%] mb-[3%] h-auto w-[24.74%]" />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                {children}
            </div>
        </MotionConfig>
    );
}
