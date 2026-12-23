# Jpense — Orientation post-bac au Maroc

A platform where Moroccan bac students can find everything about post-bac schools: open registrations, concours, past exam papers with corrections, cutoff grades (seuils), admission conditions, results lists, and key dates. Students don't need an account.

All content is managed by a **superadmin** from `/admin`.

---

## Quick start

```bash
npm install
npm run setup      # creates the SQLite database + base data + demo content
npm run dev        # http://localhost:3000
```

- Public site: http://localhost:3000
- Admin: http://localhost:3000/admin. The email and password are `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`. Change the password afterwards in **Paramètres → Sécurité**.

`npm run db:seed` loads only the base data: bac filières, domains and the admin account. `npm run db:demo` also adds the demo content.
The demo content (schools, seuils, PDFs, news) is **fictional**. Remove it with one click from the admin dashboard ("Supprimer la démo"). Anything you added yourself is kept.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| DB | Prisma 6 + SQLite (switch `provider` to `postgresql` for Postgres) |
| UI | Tailwind CSS v4, light/dark theme, mobile-first |
| Auth | Signed JWT cookie (jose) + bcrypt, `proxy.ts` guard + check in every action |
| Files | Local disk (`storage/uploads`) behind an abstraction (`src/lib/storage.ts`) |

---

## Features

### Public site (no login)
- **Deliberately simple design**: neutral colours, plain lists instead of cards, 4 menu items (Écoles, Actualités, Agenda, Simulateur). Green is only used for "inscriptions ouvertes".
- **Home**: search, key dates (open registrations first, with countdown), latest news, domains.
- **School directory** (`/ecoles`): search + domain + **my bac filière**, and an "inscriptions ouvertes" toggle (`secteur`, `ville`, `acces` still work as URL parameters).
- **School page** (`/ecoles/[slug]`): live registration status in one line, then simple tabs: **Présentation** (key facts, contact, network schools, news) · **Conditions** · **Seuils** (filière × year) · **Concours** (sujet + corrigé paired by subject) · **Documents** · **Dates**. All tabs are server-rendered (SEO), and `#seuils`-style links open the right tab.
- **Network inheritance**: "ENSA Agadir" automatically shows the seuils, conditions and concours of the "ENSA" network when it has none of its own. You enter the data once.
- **Simulator** (`/simulateur`): the student enters national, regional and CC grades. Each school's note is computed with **its own formula** (e.g. 75/25/0) and compared to the latest seuil. Everything runs in the browser.
- **Seuils explorer** (`/seuils`): school × filière matrix, or a ranking per filière with year-over-year change.
- **Past concours** (`/concours`), **Agenda** (`/agenda`) with **add to calendar (.ics) and a reminder the day before**.
- **"Mes écoles"**: students star schools (saved in the browser, no account) and get a personal feed of deadlines and news.
- Accent-insensitive search (`medecine` = `Médecine`), Ctrl+K, one share button (native share sheet on mobile, so WhatsApp works), SEO (sitemap, JSON-LD, OpenGraph), installable as a PWA.

### Superadmin (`/admin`)
- **Dashboard**: stats, top downloads, most-read news, and a **"À compléter" checklist** (schools missing this year's seuils, conditions or upcoming dates).
- **Schools**: full form (Markdown editor with preview, logo, accepted filières, selection formula, network) and per-school tabs for **Seuils / Documents / Dates clés**.
- **Seuils grid editor**: filières × years in one table. You can **paste a column straight from Excel** and it fills down automatically.
- **Bulk document upload**: drag and drop several files with a progress bar. **Type, year and subject are guessed from the file name** (`ENSA_2024_Maths_Corrige.pdf` → Corrigé, 2024, Mathématiques), and you can edit each row before sending.
- **News**: Markdown editor, cover image, related schools, attachments (admitted lists…), pin, draft, **scheduled publishing**.
- **Agenda**: registration periods drive the "Inscriptions ouvertes" badges site-wide. **"Duplicate for next year"** recreates last year's calendar in one click.
- **Settings**: site name, **announcement banner**, social links (WhatsApp channel, Instagram, TikTok, Telegram), domains, bac filières, password.

---

## Project structure

```
prisma/schema.prisma      Data model (School, Seuil, Document, News, Event, Filiere, Category…)
prisma/seed.ts            Base data + demo
src/app/(site)/…          Public pages
src/app/admin/…           Admin (login + (panel) protected)
src/app/api/admin/upload  File upload (auth checked)
src/app/telecharger/[id]  Document download (counts downloads)
src/app/media/[...key]    Public images (logos, covers)
src/actions/…             Server actions (all call requireAdmin())
src/components/…          UI (site/, admin/, ui.tsx)
src/lib/…                 db, auth, storage, constants, utils
src/proxy.ts              /admin protection
```

## Deployment (production)

**Simplest option: a VPS (OVH, Hetzner, Contabo…) with SQLite.**

```bash
npm ci
npx prisma db push
npm run db:seed          # no demo
npm run build
npx pm2 start npm --name jpense -- start
```

- Put Nginx/Caddy in front with HTTPS. Set `client_max_body_size 30m;` for uploads.
- Set a strong `SESSION_SECRET` and `NEXT_PUBLIC_SITE_URL=https://your-domain.ma`.
- **Back up** `prisma/dev.db` and `storage/uploads/` every day (cron + rclone to S3/Backblaze).

**Vercel / serverless**: the disk isn't persistent there. You would need Postgres (Neon, Supabase) and S3/Cloudflare R2 storage. Only `src/lib/storage.ts` would have to change.

---

## Next ideas (not built yet)

1. **Alerts without an account**: WhatsApp channel or Telegram bot that is posted to automatically when you publish an important news item. Web Push could be added after that.
2. **"Find my name" in lists**: import admitted/preselected lists as CSV to make them searchable by CNE or Massar code. This needs thought about personal data (CNDP).
3. **Arabic version** (RTL): the content already supports `dir="auto"`. The interface would still need translating.
4. **Comparison** of 2–3 schools side by side (seuils, cost, duration, diploma).
5. **Multiple editors** with roles (editor vs superadmin) and a change history.
6. **Bulk CSV import** for seuils and schools so you can start with a lot of data quickly.
7. **Simple analytics** (Plausible / Umami) to see which schools and documents students look at most.
