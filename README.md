# INFRONEX Project Control

From foundation to handover. Plans, tracks and reports construction projects.

## Try it on your computer (demo mode)

1. Install Node.js LTS (version 20.9 or newer) from https://nodejs.org
2. Windows: double-click `start-windows.bat`. Mac or Linux: run `npm install`, then `npm run demo`.
3. Open http://localhost:3000 and choose Admin, Planning or Site user.

The first start takes a few minutes. Demo data is kept in `demo-data.json` on your computer. Delete that file to start again.

## Put it online

1. **Supabase:** open SQL Editor, paste all of `supabase/schema.sql`, press Run.
2. **Vercel:** import this repository. In Settings > Environment Variables fill in the names in `.env.example`, then deploy.
3. **First password:** open the site. It asks once for the setup code (your `CRON_SECRET`, or the `setup_code` row in the `plt_settings` table when that is empty) and a password for Planning. Planning then sets the other two passwords in User Management. (`npm run set-passwords` does the same from a computer.)

The daily backup and reminders run at 06:00 IST.

Without Supabase keys a hosted site refuses to start; it never falls back to demo mode.

## Change the names

Name, tagline, company and logo are in `src/lib/config.ts`. The offline page (`public/offline.html`) and the logo picture (`npm run brand`) carry the name too.

## Checks

`npm run typecheck`, `npm test` (calculations and SQL), `npm run build`, then `scripts/run-e2e.sh` (needs Python and Playwright).

## Where things are

| Folder | What |
|---|---|
| `src/lib/engine.ts` | The one calculation engine for screens, Excel, PDF and PPT |
| `src/lib/library-data.ts` | Activity library, Appendix A and B |
| `src/lib/registers.ts` | Every record page: columns, rights and calculated values |
| `src/server` | Sign-in, rights, database, backup |
| `supabase/schema.sql` | Tables. Made with `npm run sql` |

## Not built yet

PDF schedule import; indent / outdent of tasks; IFC model viewing and linking; 360° photos and drone comparison; site weather; browser push alerts; Google sign-in; automatic nightly backup of the photo files themselves; MarCom pages; native Excel charts (a chart picture is used).
