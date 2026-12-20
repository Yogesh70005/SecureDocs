# SecureDocs

SecureDocs is a responsive, frontend-first document library and PDF toolkit. It uses Next.js, React, TypeScript, Tailwind CSS, Lucide icons, and the requested shadcn folder component.

## Web app and Android

[![Open SecureDocs](https://img.shields.io/badge/Open-SecureDocs-4779ef?style=for-the-badge)](https://securedocs-phi.vercel.app)
[![Download Android APK](https://img.shields.io/badge/Download-Android%20APK-527df0?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Yogesh70005/SecureDocs/releases/download/v1.0.0/app-debug.apk)

- Production web app: https://securedocs-phi.vercel.app
- Android install: open the production app in Chrome, then use **Install app**.
- A native Android wrapper is included in `android/`; it loads the production Vercel URL instead of `localhost`.

To build a debug APK:

```bash
npm run android:sync
npm run android:apk
```

The APK is generated under `android/app/build/outputs/apk/debug/app-debug.apk`.

## Supabase setup

The Supabase client foundation and a private, per-user database/storage schema are included. Authentication and cloud document storage are not connected to the UI yet. To configure the project:

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Supabase project API settings.
4. In Supabase Dashboard, open **SQL Editor**, create a query, paste the contents of `supabase/migrations/20261220140700_initial_schema.sql`, and run it.
5. Restart the Next.js dev server.

Use the publishable key only. Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_*` variable or in browser code.

The app now includes Supabase proxy session refresh and the `/auth/callback` route for email or OAuth sign-in. The login UI and cloud library migration remain separate steps.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Prototype screens

- **Library:** mock examples plus real user uploads, folder/favorites filtering, search, preview, and grid/list views. User files persist in this browser using IndexedDB. This local prototype does not encrypt, sync, or back up those files.
- **PDF tools:** searchable catalog with working client-side PDF-to-text, PDF-to-DOCX, first-page PDF-to-JPG, JPG/PNG-to-PDF, DOCX-to-text, and text-to-PDF conversions. Results download and are saved back to the library.
- **Security:** account security overview and settings entry points.
- **Developer:** sample API usage and mock API-key management.
- **Folders:** create folders with the animated folder component.
- **Document PIN protection:** uploads and converted documents can be protected with a 4–6 digit PIN. The PIN is stored as a hash, and the document requires PIN verification before previewing.

The app remains a local frontend MVP: sample content, accounts, API keys, and security settings are mock data. Uploaded documents and converted results are stored only in the current browser profile, not synced or backed up. More advanced operations (such as merge, OCR, signing, protected PDF handling, and Office-to-PDF) need the SecureDocs backend and are reported as unavailable rather than shown as successful.

## Checks

```bash
npm run lint
npm run build
```
