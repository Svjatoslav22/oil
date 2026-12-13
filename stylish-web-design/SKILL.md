---
name: stylish-web-design
description: Use when building or redesigning a website, landing page or UI component (React/Next.js/Tailwind) that must look designed, with animations and integrations, not generic AI output.
---

# Stylish web design (anti-AI-slop)

Stack default: Next.js + React + TypeScript + Tailwind CSS. Never invent libraries, props or APIs that are not in the project or request.

## Workflow (always in this order)
1. Direction first. Before code, state in 3 lines: audience, one visual direction (editorial minimal / strict tool UI / warm craft / high-contrast dark / playful), and one memorable idea (a signature interaction, layout or visual device). If the user gave a reference (link or screenshot), name what exactly is borrowed (spacing, type, motion, grid); never copy it.
2. Tokens. Small system: 1 background, 1-2 surfaces, text + muted text, ONE accent; 2 fonts max with a real size scale; spacing scale; one radius rule; one border style. Put them in CSS variables / Tailwind theme.
3. Layout. One clear primary action per screen. Break the template: avoid hero -> 3 equal cards -> CTA -> footer. Use asymmetry, bento grid, sticky sections, big type, product-in-context hero.
4. Craft. Hairline borders (1px, border-white/10) instead of heavy shadows. All states: hover, focus-visible, active, disabled, loading, empty, error. Responsive from 360px.
5. Motion. Purposeful only: 150-300ms transitions, ease-out; staggered reveals; cursor effects light, off on touch, respect prefers-reduced-motion. Prefer CSS/Tailwind; Framer Motion or GSAP only when needed; Three.js/Spline/Rive/Lottie only for one hero moment. Animate transform/opacity only.
6. Integrations. Pick real ones that fit the idea (forms, Resend, CMS/MDX, Stripe, auth, maps, analytics, AI chat). Typed, error-handled code, env vars, no fake keys.
7. Unslop audit (mandatory before the final answer). Check and FIX in code: 1 Spacing, 2 Color and contrast, 3 Icons, 4 Copy (short, human), 5 Typography (hierarchy, line-height, 55-75ch), 6 Layout focus, 7 Details (radii, borders, states), 8 Visuals (no random placeholders), 9 Motion. Then report in 2-3 lines what was fixed.

## Hard bans
- Purple/pink gradient on white, glowing blobs, glassmorphism everywhere
- Identical icon-on-top cards in rows of three
- Default Inter-only look with no type contrast
- Emoji as icons, stock filler, lorem ipsum
- Heavy shadows on every element, bounce/spin animations

## Reference files
If the project has unslop-checklist.md, hairline-rules.md, hallmark-styles.md or references.md, read them first and follow them over these defaults.

## Output
Working code first, then a short note on the chosen direction and the audit result. Offer one concrete next improvement.
