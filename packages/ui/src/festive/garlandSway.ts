/**
 * The string lights' answer to the pointer: a passing cursor is a gust that pushes the bulbs it
 * crosses, and each bulb then swings on its socket like a damped pendulum until it hangs still.
 * Pure numbers here; FestiveGarland owns the listeners and writes the angles to the DOM.
 */

export interface SwayState {
    /** Degrees from the bulb's resting tilt. */
    angle: number;
    /** Degrees per second. */
    velocity: number;
}

/** How far (px, along the wire) a passing pointer still moves a bulb. */
export const SWAY_REACH = 72;
/** A bulb never swings further than this, however hard it is pushed. */
export const SWAY_MAX_ANGLE = 42;

/** Pendulum constants: about one swing per second, settling in roughly three seconds. */
const STIFFNESS = 38;
const DAMPING = 2.2;
/** Degrees per second gained per pixel the pointer travels right next to the bulb. */
const PUSH = 4.2;
const REST_ANGLE = 0.08;
const REST_VELOCITY = 0.6;

/**
 * The push on a bulb from a pointer that moved `travel` px (signed: right is positive) at
 * `distance` px from it. Full strength at the bulb, easing to nothing at SWAY_REACH, so a pass
 * along the string hands the gust from bulb to bulb.
 */
export function swayPush(distance: number, travel: number) {
    const reach = 1 - Math.abs(distance) / SWAY_REACH;
    if (reach <= 0) return 0;
    return travel * PUSH * reach * reach;
}

/** Advances one bulb by `dt` seconds (semi-implicit Euler; `dt` is clamped by the caller). */
export function stepSway(state: SwayState, dt: number) {
    state.velocity += (-STIFFNESS * state.angle - DAMPING * state.velocity) * dt;
    state.angle += state.velocity * dt;
    if (state.angle > SWAY_MAX_ANGLE) {
        state.angle = SWAY_MAX_ANGLE;
        state.velocity = Math.min(state.velocity, 0);
    } else if (state.angle < -SWAY_MAX_ANGLE) {
        state.angle = -SWAY_MAX_ANGLE;
        state.velocity = Math.max(state.velocity, 0);
    }
}

export function isSwayAtRest(state: SwayState) {
    return Math.abs(state.angle) < REST_ANGLE && Math.abs(state.velocity) < REST_VELOCITY;
}
