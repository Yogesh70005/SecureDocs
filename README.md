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

The app uses Supabase Auth for email/password sessions and a private Supabase Storage bucket for signed-in document files. To configure a Supabase project:

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Supabase project API settings.
4. In Supabase Dashboard, open **SQL Editor**, create a query, paste the contents of `supabase/migrations/20261220140700_initial_schema.sql`, and run it.
5. Restart the Next.js dev server.

Use the publishable key only. Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_*` variable or browser code.

The app includes session refresh and `/auth/callback` handling. After signup, users can request another confirmation email from the login UI. Supabase's default mailer is best-effort, currently limited to 2 emails per hour, and only sends to email addresses belonging to the Supabase project's organization. Other recipients require custom SMTP. Providers such as Resend require a verified sender domain; a `localhost` URL or Vercel's shared `*.vercel.app` hostname is not a sender domain. Social sign-in still needs to be aligned with Supabase Auth before it can access the cloud document APIs.

## Local MySQL backend foundation

MySQL Workbench is a database client; the MySQL Server must also be running. For local setup:

1. Copy the `MYSQL_*` settings from `.env.example` into `.env.local` and enter the local MySQL username and password. Keep these values server-only; do not use a `NEXT_PUBLIC_` prefix.
2. Create and select a database matching `MYSQL_DATABASE` in MySQL Workbench. Open `database/mysql/schema.sql` and execute it to create the starter tables for folders, document metadata, and processing-job records.
3. Restart the Next.js dev server and open `http://localhost:3000/api/health/mysql`. A successful connection returns `{"status":"ok","database":"mysql"}`.

The app uses MySQL for authenticated document metadata and the private `securedocs` Supabase Storage bucket for file bytes. Apply `supabase/migrations/20261220140700_initial_schema.sql` in the Supabase SQL Editor to create the private bucket and its user-scoped storage policies. Signed-in uploads sync to cloud storage; signed-out use remains local to IndexedDB. AI/translation processing is not connected. Vercel cannot reach a MySQL server running only on your computer, so production requires a hosted MySQL endpoint and its server-only environment variables.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Prototype screens

- **Library:** mock examples plus real user uploads, folder/favorites filtering, search, preview, and grid/list views. Signed-in uploads use private cloud storage; signed-out files persist in this browser using IndexedDB.
- **PDF tools:** searchable catalog with working client-side PDF-to-text, PDF-to-DOCX, first-page PDF-to-JPG, JPG/PNG-to-PDF, DOCX-to-text, and text-to-PDF conversions. Results download and are saved back to the library.
- **Security:** account security overview and settings entry points.
- **Developer:** sample API usage and mock API-key management.
- **Folders:** create folders with the animated folder component.
- **Document PIN protection:** local uploads and converted documents can be protected with a 4–6 digit PIN. PIN locking is not applied to cloud documents.

The app is a frontend MVP with sample content and mock API-key/security settings. Signed-in documents are stored in the private Supabase bucket with metadata in MySQL; signed-out files and converted results remain in the current browser's IndexedDB. Conversions run in the browser. AI/translation and advanced operations (such as merge, OCR, signing, protected PDF handling, and Office-to-PDF) are not connected to backend processing.

## Checks

```bash
npm run lint
npm run build
```
