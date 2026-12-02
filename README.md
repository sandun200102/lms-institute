# Combined Maths – MERN Learning Website

Supabase (Postgres + Storage) + Express + React (Vite) + Tailwind CSS. Helvetica font, Framer Motion animations, English / සිංහල / தமிழ් language switch.

## Features

**Public site** – Home (hero image + text slideshow), Papers (by category, filter by year, search), Maths Courses, Contact Us, Signup / Login / Forgot-change password.

**Signup flow** – A/L Year (dropdown), Name, Email, Contact number, Province (dropdown), District (dependent dropdown), School, Image (optional), Gender, Password, Confirm password →
6-digit verification code emailed via **Google Apps Script** → enter code → redirected to Login + **welcome email with Index Number**
(`AL` + A/L year + 5 digits, e.g. `AL202600001`).

**Login** – with email *or* index number. "Forgot / change password" → code emailed → set new password.

**Student dashboard** – Overview (index number, class-fee status, upcoming classes), Class Schedule (image cards, locked until class fee access is given), Notes, Materials, Profile & Settings (edit profile + update password).

**Admin dashboard**
- Overview, Students (search/filter by year/province/district, view, edit, block, delete, grant access, CSV export)
- Class Schedules: image card, date/time, Zoom link, text, notes/papers/materials/recordings/links – full add / view / edit / delete
- **Class Access**: give access to one student, an A/L year group or all students. Access **ends automatically at the end of the month**.
- Paper Uploads + Paper Categories, Notes & Materials, Courses, Hero Slides (home page slideshow)
- Options: add A/L years, provinces, districts
- Reports (charts, print / save as PDF) and History (activity log), Messages (contact form)

## Write Papers (timed papers)

**Admin → Write Papers**
- *Papers & Schedule*: upload the **Applied** paper, the **Pure** paper, or both (one is enough). Each uploaded paper has its own **time duration** (minutes) and total marks.
- Publish with **Schedule now** or **Schedule later** (date + time). Scheduled papers appear on the student dashboard automatically when the time arrives – no manual step.
- *Student Submissions & Marks*: see student name + index number, view / download answer files, enter marks, filter by paper / part / year / marked status and sort marks **high → low** (or low → high). CSV export included.

**Student → Write Papers**
- Each paper card has **Start Applied Paper** / **Start Pure Paper**. Clicking starts the countdown (server time, cannot be restarted), opens the question paper and shows the timer.
- When finished (or when time is up) the student uploads photos / PDF of the answers. After upload that part shows **Uploaded**, the other part shows **To-do**, and once the admin adds marks the student sees them on the card.
- After the timer ends there is a grace period for uploading (default 15 min, set `UPLOAD_GRACE_MIN` in `.env`); uploads after the timer are flagged **Late**.

**Papers page (website / Admin → Paper Uploads)** – every paper card can hold an Applied file and a Pure file (either or both) with a Download button for each.

## Video Courses (YouTube + MCQ)

**Admin -> Courses -> Add**: course name, description, image, **Free / Paid** (price for paid), A/L year, **PDFs & materials**, and any number of **YouTube videos** - each with its own MCQ questions (2-6 answers, mark the correct one).
- Paid courses are locked. Use the **Students** button in the course list to give access to one student or a whole A/L year, and to see every student's progress and marks.
- Editing a course keeps student progress (videos keep their ids).

**Student -> My Courses**: opening a course auto-plays the first unfinished video inside the site (YouTube IFrame API). When the video ends the MCQ quiz appears; answers are marked on the server and the marks + correct answers are shown immediately. Videos unlock one after another. When every video quiz is done the course shows **Completed** with the total marks; students can re-watch videos and retake quizzes any time.

**Public**: Home shows the latest courses (Free / Paid badge), Courses list + course detail page, and an **About Us** page (edit text in `client/src/pages/About.jsx`).

Note: browsers may block autoplay with sound in rare cases - the student then just presses play once.

## Setup (Supabase)

Requirements: Node 18+, a free Supabase project (https://supabase.com).

**1) Create the database tables + storage bucket**
Supabase Dashboard -> **SQL Editor** -> New query -> paste everything from `server/supabase/schema.sql` -> **Run**.
This creates all tables, turns on Row Level Security (so the public anon key can't read anything) and creates a public Storage bucket named `uploads`.

**2) Copy the 3 Supabase values into `server/.env`**
```bash
cd server
cp .env.example .env
```
| `.env` key | Where to find it in Supabase |
|---|---|
| `SUPABASE_DB_URL` | Project Settings -> Database -> Connection string -> **URI** (Session pooler). Replace `[YOUR-PASSWORD]` with your database password |
| `SUPABASE_URL` | Project Settings -> API -> **Project URL** |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings -> API -> **service_role** key (secret - server only!) |

Also set `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

**3) Run**
```bash
# Backend
cd server
npm install
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

First start creates the admin account from `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) and seeds Sri Lankan provinces/districts, A/L years and paper categories.
Login with the admin email at `/login` -> you are taken to `/admin`.

## Google Apps Script (email sender)

1. Open https://script.google.com → **New project** → paste `google-apps-script/Code.gs`.
2. Change `SECRET` to a long random text and put the **same** value in `server/.env` → `APPS_SCRIPT_SECRET`.
3. **Deploy → New deployment → Web app** → Execute as **Me**, Who has access **Anyone** → authorize.
4. Copy the Web-app URL into `server/.env` → `APPS_SCRIPT_URL`.

If `APPS_SCRIPT_URL` is empty, emails (verification codes) are printed in the server console – handy for testing.

## Production

- `cd client && npm run build` → host `client/dist` (Netlify/Vercel/Nginx). Set `VITE_API_URL=https://your-api.com/api` and `VITE_FILE_URL=https://your-api.com` before building.
- Host `server` on any Node host (Render, Railway, VPS). Set `CLIENT_URL` to your site URL, a strong `JWT_SECRET`, and the `SUPABASE_*` values. No persistent disk is needed any more.
- All uploads (papers, images, answer sheets) are stored in the Supabase Storage bucket `uploads`; the database keeps their public URLs.
- Supabase **free plan** limits a single file to 50 MB (the server still accepts up to 100 MB - raise the limit in Storage settings on a paid plan).
- The bucket is public-read (same as the old `/uploads` folder: anyone with the link can open a file). Links are long and random, but they are not private.

## Notes

- Languages: change in the navbar. Texts typed by admin (course titles, slide text…) are shown as entered; fixed UI text is translated. Add more translations in `client/src/i18n.js`.
- Class access scopes: *student*, *year*, *all*. Access check is on the server, so locked classes cannot be opened by URL.


## Update: O/L Maths, recording links, sticky navbar

- **Database migration (run once)**: Supabase -> SQL Editor -> paste `server/supabase/migration_ol_and_recording.sql` -> Run.
- **O/L Maths** (navbar + footer + `/ol-maths`): two sections - *Courses* and *Papers*. Manage them in **Admin -> O/L Maths -> O/L Courses / O/L Papers**. A/L pages are unchanged.
- **Class Schedules**: new **Recording link** field. Students see a *Watch Recording* button inside the class (and a Recording tag on the card).
- **Navbar** now stays at the top while scrolling on every screen size (the old `overflow-x: hidden` on `<body>` was breaking `position: sticky`).
- **Mobile hero**: heading / text / buttons now sit at the top of the hero.


## Recordings, marking schemes, marks graph and WhatsApp update

EXISTING DATABASE: Run `server/supabase/migration_marking_schemes.sql` in Supabase SQL Editor before starting the updated backend. Keep earlier migrations applied. New installations use `server/supabase/schema.sql`.

- Admin > Class Schedules > Edit: add/change the optional recording link after class. Students with class access open the class and select Watch Recording.
- Admin > Paper Uploads: optional separate Applied, Pure and general marking scheme uploads. O/L Papers also supports an optional scheme. Students get separate download buttons.
- Admin > Write Papers > Create/Edit: optional marking scheme for each part. Students can view it after submitting or after their submission time ends; it stays hidden while writing.
- Student dashboard and My Marks: colorful graph with paper names on X and actual marks on Y. Applied/Pure parts have separate bars. Hover/focus for full details, scroll on mobile. Marks tables remain available.
- Admin > Website > Website Settings > WhatsApp number: controls Join WhatsApp on the student dashboard. Use 0771234567 or +94771234567. Empty hides the button. Opens a direct conversation with this number.

No new dependencies. Run server and client separately with your existing environment settings.


## WhatsApp groups by A/L year

From the server folder, run `node migrate-updates.js` using the existing .env database connection. Alternatively run migration_whatsapp_year_groups.sql in Supabase SQL Editor (and any earlier unapplied migrations).
Admin > Website Settings > Student WhatsApp groups by A/L year: paste a separate https://chat.whatsapp.com/... invite link for each year and Save. Years come from Admin Options. Blank hides that year's button. Student dashboard fetches only the signed-in student's year link; the public website settings endpoint does not expose group links. The contact number remains for public contact details only.


## Hero video uploads

Run `node migrate-updates.js` from server (or apply server/supabase/migration_hero_video.sql in Supabase SQL Editor). Admin > Hero Slides and Mobile Hero Images & Videos now accept optional MP4/WebM uploads. Video takes priority over the image; image acts as a poster/fallback. Use Change to replace a video or Remove video to return to the image. Save after upload/removal. Mobile slides require either image or video. A mobile slide without a title stays as media only.

Videos autoplay muted, inline, with cover cropping. A single slide loops; with multiple slides the video finishes before advancing. Images keep the 5.5-second slideshow timing. Failed videos fall back to the image and slideshow timing. Autoplay still depends on browser/device settings. Use H.264 MP4 for broad compatibility, landscape desktop and portrait mobile, and keep videos compressed. The existing storage bucket's size and allowed MIME type settings must allow your upload; no storage plan changes are made by this update.


## Course quiz question images

Admin > Courses (including O/L Courses) > Add/Edit > video MCQ questions: enter question text, upload a question image, or add both. At least one is required. Images can be changed/removed. Answer choices remain text/math and require at least two answers plus a selected correct answer. Students see the image in both quiz and answer review and can click to open full size. Existing text questions still work. Stored in the existing courses.videos JSONB field; no new database migration for this feature.

## Institute setup

For an existing Supabase database, run `server/supabase/migration_institute.sql` in **Supabase → SQL Editor** before deploying the updated server. For a new database, use `server/supabase/schema.sql`.

- Set the institute name and logo in **Admin → Website → Website Name, Logo & Contact**. Update any custom hero slide text and media under **Hero Slides** and **Mobile Hero Images**.
- Add available exam years in **Admin → Reports & Settings → Options**. Only A/L registrations prompt for an exam year.
- Use **Admin → Classes & Exams → Teachers & Subjects** to enter each teacher, subject and level they teach. The public **Teachers** page filters these entries by level and subject.
- Use **Class Schedules** to publish a schedule for a level. An optional A/L year restricts it to that batch. Schedules with both fields blank are available to all levels, subject to the existing class access rules.
- Index numbers are issued on email verification. The prefixes are `G01` through `G11`, `OL`, and `AL` followed by the exam year. For example, `G0700001`, `OL00001`, and `AL202700001`. Existing verified accounts keep their index numbers.

## Teacher dashboard

For an existing database, apply `server/supabase/migration_institute.sql` first if needed, then `server/supabase/migration_teacher_dashboard.sql` in the Supabase SQL Editor. Fresh installations use the updated `server/supabase/schema.sql`.

1. Go to **Admin → Classes & Exams → Teacher Accounts**. Create an account with a name, login email, password, photo and public bio. Tick any of **Class Schedules**, **Class Notes**, **Class Materials**, and **My Profile** to grant access.
2. Open **Teaching Assignments** and select the teacher account, grade, and subject. Repeat for each grade and subject they teach. Existing directory entries can be edited to link them to the teacher account.
3. The teacher signs in through **Login** with the email and password supplied by the admin. The dashboard lists their assigned classes. Enabled modules manage only content owned by the teacher and attached to one of their assignments. Students see schedules and resources for their grade, with an optional A/L year filter.
4. Edit the institute introduction under **Admin → Website → Website Name, Logo & Contact → About the Institute**. The introduction and public teacher bios appear on Home and About Us.
