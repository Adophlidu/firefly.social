'use client';

import { memo, type Ref, useEffect, useImperativeHandle, useRef } from 'react';

export interface RipParticlesHandle {
    /** Sparks drawn into the seal, per second. */
    setFlow: (rate: number, color: string) => void;
    /** Slow embers rising around the revealed card, per second. */
    setEmbers: (rate: number, color: string) => void;
    burst: (count: number, colors: string[], power: number) => void;
}

const Kind = { Inflow: 0, Burst: 1, Ember: 2 } as const;
type Kind = (typeof Kind)[keyof typeof Kind];

interface Particle {
    kind: Kind;
    x: number;
    y: number;
    px: number;
    py: number;
    vx: number;
    vy: number;
    age: number;
    life: number;
    size: number;
    color: string;
    /** Inflow: polar position around the origin. Ember: sway phase. */
    angle: number;
    radius: number;
    reach: number;
    spin: number;
}

interface Emitter {
    rate: number;
    color: string;
    carry: number;
}

interface RipParticlesProps {
    ref: Ref<RipParticlesHandle>;
    /** The seal's center, as fractions of the canvas. */
    originX?: number;
    originY?: number;
}

const MAX_PARTICLES = 900;

/** The stage's spark layer: one additive canvas for the inflow, the burst and the embers. */
export const RipParticles = memo(function RipParticles({ ref, originX = 0.5, originY = 0.5 }: RipParticlesProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particles = useRef<Particle[]>([]);
    const flow = useRef<Emitter>({ rate: 0, color: '#ffffff', carry: 0 });
    const embers = useRef<Emitter>({ rate: 0, color: '#ffffff', carry: 0 });
    const size = useRef({ width: 0, height: 0 });
    const origin = useRef({ x: originX, y: originY });

    useEffect(() => {
        origin.current = { x: originX, y: originY };
    }, [originX, originY]);

    useImperativeHandle(ref, () => ({
        setFlow: (rate, color) => {
            flow.current.rate = rate;
            flow.current.color = color;
        },
        setEmbers: (rate, color) => {
            embers.current.rate = rate;
            embers.current.color = color;
        },
        burst: (count, colors, power) => {
            const { width, height } = size.current;
            const cx = width * origin.current.x;
            const cy = height * origin.current.y;
            for (let index = 0; index < count; index += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = power * (0.25 + Math.random() ** 1.6);
                particles.current.push({
                    kind: Kind.Burst,
                    x: cx,
                    y: cy,
                    px: cx,
                    py: cy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    age: 0,
                    life: 0.7 + Math.random() * 1.1,
                    size: 0.8 + Math.random() * 2.2,
                    color: Math.random() < 0.25 ? '#FFFFFF' : colors[index % colors.length],
                    angle: 0,
                    radius: 0,
                    reach: 0,
                    spin: 0,
                });
            }
        },
    }));

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        if (!canvas || !context) return;

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            const { clientWidth: width, clientHeight: height } = canvas;
            size.current = { width, height };
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
        };
        resize();
        window.addEventListener('resize', resize);

        const spawn = (emitter: Emitter, dt: number, create: () => Particle) => {
            emitter.carry += emitter.rate * dt;

            while (emitter.carry >= 1) {
                emitter.carry -= 1;
                if (particles.current.length < MAX_PARTICLES) particles.current.push(create());
            }
        };

        let frame = 0;
        let last = performance.now();
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;
            const { width, height } = size.current;
            const cx = width * origin.current.x;
            const cy = height * origin.current.y;
            const reach = Math.hypot(width, height) * 0.55;

            spawn(flow.current, dt, () => {
                const angle = Math.random() * Math.PI * 2;
                const radius = reach * (0.55 + Math.random() * 0.45);
                const x = cx + Math.cos(angle) * radius;
                const y = cy + Math.sin(angle) * radius;
                return {
                    kind: Kind.Inflow,
                    x,
                    y,
                    px: x,
                    py: y,
                    vx: 0,
                    vy: 0,
                    age: 0,
                    life: 4,
                    size: 0.7 + Math.random() * 1.6,
                    color: Math.random() < 0.2 ? '#FFFFFF' : flow.current.color,
                    angle,
                    radius,
                    reach: radius,
                    spin: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.5),
                };
            });
            spawn(embers.current, dt, () => {
                const x = cx + (Math.random() - 0.5) * Math.min(width, 900);
                const y = cy + height * (0.15 + Math.random() * 0.4);
                return {
                    kind: Kind.Ember,
                    x,
                    y,
                    px: x,
                    py: y,
                    vx: 0,
                    vy: 26 + Math.random() * 60,
                    age: 0,
                    life: 2.2 + Math.random() * 2.4,
                    size: 0.8 + Math.random() * 2,
                    color: Math.random() < 0.15 ? '#FFFFFF' : embers.current.color,
                    angle: Math.random() * Math.PI * 2,
                    radius: 0,
                    reach: 0,
                    spin: 0.6 + Math.random() * 1.4,
                };
            });

            context.clearRect(0, 0, width, height);
            context.globalCompositeOperation = 'lighter';
            context.lineCap = 'round';

            const alive: Particle[] = [];
            for (const particle of particles.current) {
                particle.age += dt;
                particle.px = particle.x;
                particle.py = particle.y;
                let alpha = 0;

                if (particle.kind === Kind.Inflow) {
                    const progress = 1 - particle.radius / particle.reach;
                    particle.radius -= reach * (0.12 + progress * progress * 1.5) * dt;
                    particle.angle += particle.spin * (1 + progress * 3) * dt;
                    particle.x = cx + Math.cos(particle.angle) * particle.radius;
                    particle.y = cy + Math.sin(particle.angle) * particle.radius;
                    alpha = Math.min(1, 0.1 + progress * 1.4);
                    if (particle.radius < 16) continue;
                } else if (particle.kind === Kind.Burst) {
                    const drag = 0.955 ** (dt * 60);
                    particle.vx *= drag;
                    particle.vy = particle.vy * drag + 220 * dt;
                    particle.x += particle.vx * dt;
                    particle.y += particle.vy * dt;
                    alpha = Math.max(0, 1 - particle.age / particle.life) ** 1.4;
                } else {
                    particle.y -= particle.vy * dt;
                    particle.x += Math.sin(particle.age * particle.spin + particle.angle) * 14 * dt;
                    alpha = Math.sin(Math.PI * Math.min(1, particle.age / particle.life)) * 0.85;
                }
                if (particle.age >= particle.life) continue;
                alive.push(particle);

                context.globalAlpha = alpha;
                context.strokeStyle = particle.color;
                context.fillStyle = particle.color;
                if (particle.kind === Kind.Ember) {
                    context.beginPath();
                    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                    context.fill();
                } else {
                    context.lineWidth = particle.size;
                    context.beginPath();
                    context.moveTo(particle.px, particle.py);
                    context.lineTo(particle.x, particle.y);
                    context.stroke();
                }
                // A wide, faint halo around each spark.
                context.globalAlpha = alpha * 0.06;
                context.beginPath();
                context.arc(particle.x, particle.y, particle.size * 3.2, 0, Math.PI * 2);
                context.fill();
            }

            particles.current = alive;
            context.globalAlpha = 1;
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" aria-hidden />;
});
