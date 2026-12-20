# SecureDocs Space UI

The app uses a fixed Three.js canvas behind the Next.js App Router content. The canvas is browser-only and mounted once in the root layout.

## Components

- `SpaceBackground`: spiral galaxy, stars, planets, Saturn ring, sun, shooting stars and state ripples.
- `SpaceLayer`: dynamic browser-only wrapper for `SpaceBackground`.
- `GlassCard`, `GlassButton`, `GlassNavbar`, `GlassSidebar`, `GlassModal`, `GlassInput`: reusable Liquid Glass UI primitives.
- Existing cards, sidebar, navbar, modals, inputs and buttons use matching global glass tokens and classes.

## Space states

The app uses `src/lib/space-store.ts`:

- `idle`: slow, calm galaxy rotation.
- `uploading(progress)`: rotation and planets speed up as `progress` moves from 0 to 1.
- `scanning`: bright ripple waves expand around the sun.
- `secured`: a short golden sun pulse.
- `threat`: red sun/highlights for a few seconds.
- `error`: dimmed red flicker for a few seconds.

Example:

```ts
import { pulseSpace, setSpaceMode, setUploadProgress } from "@/lib/space-store";

setUploadProgress(0.5);
setSpaceMode("scanning");
pulseSpace("secured");
pulseSpace("error", 1300);
```

## Connected actions

- Library: uploaded and saved documents are hidden from the dashboard until the Library navigation or folder is opened.
- Theme: the top-bar Sun/Moon control switches complete light/dark surfaces and persists in `localStorage` under `securedocs-theme`.
- Toolkit results: downloads remain available automatically; saving a result to the library is opt-in and defaults to off.
- File upload: `uploading` progress, then `idle`.
- PDF conversion: `scanning` while processing, `secured` on success, `error` on failure.
- Document PIN protection/unlock: `secured`.
- Failed IndexedDB or conversion operations: `error`.
- Folder count: mapped to a planet count (maximum 8).

Malware scanning and server threat detection do not exist in the current frontend MVP. Their production handlers should call `pulseSpace("threat")` and `setSpaceMode("scanning")`; they are marked as TODOs rather than simulated success.

The Settings panel includes a "Reduce transparency" toggle stored in `localStorage`. Reduced-motion users receive a static frame.
