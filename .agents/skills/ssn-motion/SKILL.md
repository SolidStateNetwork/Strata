---
name: ssn-motion
description: "Physics-based UI motion guidelines, damped harmonic spring presets for Blood pkg/motion, and reduced-motion-safe desktop choreography."
license: MIT
---

# SSN Motion

Design purposeful, interruptible UI motion powered by damped harmonic springs through Blood's `pkg/motion` package instead of arbitrary cubic-bezier guesses.

## Motion Principles

- Prefer damped spring physics (`stiffness`, `damping`, `mass`) so rapid user inputs interrupt and retarget smoothly without teleporting.
- Honor `strata_core.MotionPref` (`system`, `reduced`, `full`) on every animation. When reduced motion is active, disable spatial displacement and fall back to instant state updates or brief opacity fades.
- Keep desktop utility motion restrained (`ENERGY 2 / RHYTHM 2 / MOTION 2` in `DESIGN.md` Section 6.5): subtle press cues, crisp tab/switch indicators, and smooth drawer slides without decorative bounce.

## Choreography Quick Guide

| Interaction | Feel | Notes |
| :--- | :--- | :--- |
| Hover / press feedback | `crisp` | Subtle tonal step or 1-2 px lift; no overshoot |
| Mode switch thumb | `crisp` | Retarget immediately on rapid switches |
| Popover / command palette | `snappy` | Short scale + opacity transition |
| Inspector / conflict sheet | `sheet` | Pair with backdrop fade; trap focus until settled |
| Transfer list updates | `default` | Restrained row insertion, never jarring reflow |
| Confirmation indicator | `settled` | Brief status pulse only; no confetti or glow |

## Verification

- Verify `DESIGN.md` Section `## 6.5. Motion System` stays aligned with `strata_ui` `pkg/motion` parameters.
- Run `./ssn check`, `./ssn test`, and `./ssn ui-verify` after changing motion behavior.
