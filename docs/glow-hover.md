# Cursor-reactive Liquid Glass hover

All cursor, press and keyboard glow behavior is centralized in `src/components/glow/glow-init.tsx`. Mount it once in the root layout; it uses one delegated pointer listener and a `MutationObserver`.

## `data-glow`

- `card`: spotlight, rim light, lift and tilt.
- `soft`: spotlight and rim light only. Suitable for rows, tabs and sidebar items.
- `button`: spotlight, rim and press ripple. No tilt.

The initializer automatically adds `data-glow` to known cards and interactive controls and inserts `.glow-spot`, `.glow-rim` and press ripple layers.

Shared components should set a value directly:

```tsx
<div data-glow="card">...</div>
<button data-glow="button">...</button>
```

CSS variables:

- `--mx`, `--my`: pointer position inside the surface.
- `--rx`, `--ry`: card tilt angles.
- `--glow`: pointer-active value.
- `--lift`: hover lift used by cards.

Reduced-motion mode disables tilt, lift and ripple. Coarse/touch pointers keep the press ripple and scale while skipping spotlight and tilt. Reduced-transparency keeps the rim effect but removes glass blur.

Hover publishes `hover: true` to the space store, throttled in the initializer, and returns it to false after pointer exit or 150ms.
