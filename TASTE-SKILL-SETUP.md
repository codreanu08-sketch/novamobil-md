# NovaMobil — Taste Skill design experiment

This branch is isolated from `main` and is for testing a frontend redesign before production deployment.

## Install Taste Skill in the coding-agent workspace

From the repository root, run:

```bash
npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend
```

Upstream: https://github.com/Leonxlnx/taste-skill

The skill is a **coding-agent tool**, not a Next.js runtime dependency. It should not be installed in Render's production build.

## Design brief

- Store: NovaMobil, online furniture retailer in Moldova, Romanian and Russian.
- Direction: premium European + Scandinavian minimal; clean white backgrounds, considered typography, real furniture photography.
- Respect existing product data, checkout, SEO and routing.
- Prioritize mobile Safari/iPhone layout and responsive widths: 320, 360, 390, 430, 768, 1024, 1440px.
- Avoid generic AI-style gradients, crowded hero blocks, oversized shadows, and nonfunctional controls.
- Use motion sparingly and respect prefers-reduced-motion.
- Validate navigation, product cards, images, CTA buttons and overflow in a browser before merging.
- Do not deploy or merge without review.

## Status

Branch and setup instructions prepared. The CLI installation and browser review must be executed in a coding-agent workspace with repository access; adding this file alone does not install the skill.
