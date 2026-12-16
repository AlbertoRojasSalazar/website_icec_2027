# IFIP ICEC 2027 Website

Official static website repository for the **26th IFIP International Conference on Entertainment Computing (IFIP ICEC 2027)**, organised by IFIP Technical Committee 14 (TC14) and hosted by the School of Computer Science and Statistics (SCSS) at **Trinity College Dublin**, Ireland (26–29 October 2027).

---

## Purpose

This repository provides the public web portal for IFIP ICEC 2027, centralising all information required by prospective authors, reviewers, sponsors, and attendees:

- Conference overview, important dates, news announcements, and sponsors (`index.html`).
- Call for Papers, research topics, and contribution tracks (`cfp.html`).
- Submission policies, formatting templates, page limits, and portals (`submission.html`).
- Organising and scientific committee rosters (`committees.html`).
- Venue, campus map, airport transit, and accommodation details (`venue.html`).
- Upcoming sections prepared for plenary keynotes (`keynotes.html`), daily programme (`program.html`), and conference registration (`registration.html`).

---

## Project Philosophy

The website is intentionally engineered as a **zero-dependency static web application**:

- **No frameworks, bundlers, or build steps:** Built strictly with semantic HTML5, modern CSS3 (using CSS custom properties for theming and responsive layout), and native ES6 JavaScript modules (`<script type="module">`). There is no `package.json`, Node toolchain, or compilation pipeline to maintain or break over the multi-year conference lifecycle.
- **Native Web Components for shared layout:** `<site-header>` and `<site-footer>` are implemented in `js/components.js` using the browser's Custom Elements API, eliminating duplicated header/footer markup across pages without requiring a static site generator.
- **JSON-driven single source of truth:** Structured conference data lives in `data/*.json` and is rendered client-side by `js/render-data.js`. In particular, `data/dates.json` acts as the single source of truth for deadlines across the Home, Call for Papers, and Submission pages, preventing date discrepancies across pages.
- **Maintainable by conference committees:** Routine updates (extending a deadline, adding committee members, publishing news, toggling navigation states, or swapping sponsor logos) are performed by editing human-readable JSON files rather than HTML or CSS.
- **Portable and accessible:** Deployable directly to any static HTTP host (institutional web server, Apache, Nginx, GitHub Pages, etc.), with built-in accessibility features (`skip-link`, ARIA landmarks, `aria-live` regions, keyboard-accessible mobile navigation) and HTML escaping (`escapeHTML`) for safe DOM rendering.

---

## Project Structure

```text
website_icec_2027/
├── index.html                  # Home page (hero, overview, news, dates, quick links, sponsors)
├── cfp.html                    # Call for Papers (aims & scope, topics, contribution tracks)
├── submission.html             # Author submission guidelines, portals, and track rules
├── committees.html             # Conference chairs and scientific/local organisation roster
├── venue.html                  # Trinity College Dublin venue, OpenStreetMap embed, travel & hotels
├── keynotes.html               # Plenary keynote speakers (currently Coming Soon)
├── program.html                # Multi-day conference schedule (currently Coming Soon / preview)
├── registration.html           # Registration categories, fees, and visa info (currently Coming Soon)
├── css/
│   └── styles.css              # Global stylesheet (CSS custom properties, layout, components, responsive rules)
├── js/
│   ├── components.js           # Native Web Components (<site-header>, <site-footer>) & config loader
│   └── render-data.js          # Client-side JSON renderer, AoE date parser, scroll-spy, global banner
├── data/
│   ├── site-config.json        # Global conference metadata, navigation states, and feature flags
│   ├── dates.json              # Single source of truth for all deadlines & under-construction banner
│   ├── cfp.json                # Aims & scope, topic groups, and contribution track descriptions
│   ├── submission.json         # Submission portals, general policies, and per-track guidelines
│   ├── committees.json         # Organising & scientific committee sections, roles, and members
│   ├── program.json            # Multi-day schedule and session items for program.html
│   ├── news.json               # Announcements list for index.html (toggled via site-config.json)
│   └── sponsors.json           # Sponsor intro, tiers, logos, and external URLs for index.html
└── assets/
    ├── images/                 # Campus background photography (trinity-virtual-background-*.jpg)
    └── logos/                  # Official TCD, IFIP, IFIP ICEC, Springer LNCS, and sponsor logos
        └── sponsors/           # Sponsor logo files (currently placeholder SVGs sponsor-1..4.svg)
```

---

## How to Make Modifications

Most routine updates only require editing files inside `data/`. Every JSON file includes a top-level `_documentation` object describing its schema.

> **Important:** Always keep JSON syntax valid (double quotes, no trailing commas) and verify your edits locally in a browser before committing.

### 1. Global Settings, Navigation & Feature Flags (`data/site-config.json`)

- **Conference metadata (`conference`):** Update `datesSummary`, `contactEmail`, `submissionSystemName`, or `submissionUrl`. Elements tagged with `data-site-field="..."` in HTML are hydrated automatically from this object.
- **Navigation bar & footer links (`navigation`):** Each entry has a `status` field accepting one of three values:
  - `"active"` — normal link.
  - `"coming-soon"` — muted link with a `"Coming Soon"` tooltip.
  - `"hidden"` — omitted from both `<site-header>` and `<site-footer>`.
- **News section toggle (`features.showNewsSection`):** Set to `true` to reveal the **Important News** section on `index.html`, or `false` to keep it hidden.

### 2. Important Dates & Under-Construction Banner (`data/dates.json`)

`data/dates.json` powers the Home page timeline (`index.html`), the track date tables on `cfp.html`, and the per-track deadlines on `submission.html`.

- **Toggle global under-construction banner:** Set `underConstructionNotice.enabled` to `false` once the website is finalised.
- **Edit or extend a deadline:** Inside `tracks.<track-id>.<date-field>`:
  - `originalDate`: Date string in `DD Month YYYY` format (e.g., `"22 April 2027"`), or `"To be announced"`.
  - `extendedDate`: Leave as `null` normally. Set to a date string (e.g., `"29 April 2027"`) to strike through `originalDate` and highlight the extended deadline.
  - `passed`:
    - `null` (default) — automatically expires after **23:59 AoE (UTC-12)**.
    - `true` — manually force the deadline to display as passed/struck through.
    - `false` — manually force the deadline to remain active.
- **Home page timeline grouping (`homeGroups`):** Controls which `trackId` + `field` combinations appear in each grouped list on `index.html`.

### 3. Committees & Organisation (`data/committees.json`)

- Organised into `sections[]` (e.g., *Conference Chairs*, *Scientific Committees Chairs*, *Conference Organisation*), each containing `groups[]` with a `role` title and a `members[]` array.
- Add a member by inserting an object into `members`:
  ```json
  {
    "name": "Full Name",
    "affiliation": "Institution, Country"
  }
  ```
- Leave `"members": []` to automatically render `"To be announced"`.

### 4. Call for Papers (`data/cfp.json`) & Submission Guidelines (`data/submission.json`)

- **Keep track IDs synchronised:** Track `id` values (`journal-track`, `conference-track`, `work-in-progress`, `workshops`, `tutorials`, `interactive-showcase`, `student-competition`, `doctoral-consortium`) must match across `data/dates.json`, `data/cfp.json`, and `data/submission.json` so deadlines link properly.
- **Submission portals (`data/submission.json` → `generalPolicies.portals`):** Replace `"url": null` with the live URL and update `"status"` (e.g., `"Open"`) to turn a pending portal button into an active external link.
- **Policies, topics, and track instructions:** Edit `topicGroups` and `tracks` in `data/cfp.json`, and `generalPolicies.ethicsAndAI` and `tracks` in `data/submission.json`.

### 5. Conference Programme (`data/program.json`)

- Update `statusMessage` (or set it to `""` / `null` once finalised to remove the provisional banner).
- Populate `days[]` with the official conference dates and each day's `sessions[]`. Supported session `type` values include `"break"`, `"opening"`, `"keynote"`, `"paper-session"`, `"demo"`, and `"social"`.
- Once ready, set the `program` navigation item in `data/site-config.json` from `"coming-soon"` to `"active"` and update the introductory header text in `program.html`.

### 6. News (`data/news.json`) & Sponsors (`data/sponsors.json`)

- **News:** Add entries (`date`, `title`, `summary`, `link`, `linkLabel`) to `items[]` in `data/news.json` and enable `features.showNewsSection: true` in `data/site-config.json`.
- **Sponsors:** Place official logo files inside `assets/logos/sponsors/` and update `intro` and `sponsors[]` (`name`, `tier`, `logo`, `url`) in `data/sponsors.json`.

### 7. Static Pages, Hero Image & Hardcoded Elements

A few items live directly in HTML, CSS, or JS rather than JSON:

- **Venue, Keynotes, and Registration copy:** Edit `venue.html`, `keynotes.html`, and `registration.html` directly.
- **Hero background image:** Defined in `css/styles.css` under `.hero` (`url('../assets/images/trinity-virtual-background-6.jpg')`).
- **Footer contact email tag:** `js/components.js` currently appends `[PROVISIONAL]` next to the contact email in `<site-footer>`; remove that text once the official email address is confirmed.

---

## Running the Website Locally

Because the site uses native ES6 module imports (`js/components.js`, `js/render-data.js`) and `fetch()` calls to load `data/*.json`, **opening `index.html` directly via `file://` will fail due to browser CORS restrictions**. Always serve the directory over a local HTTP server.

### Step 1 — Navigate to the project root

Open a terminal and change into the repository directory:

```bash
cd /path/to/website_icec_2027
```

### Step 2 — Start a local HTTP server

Choose any of the following options (Python 3 is recommended as it requires no extra installs on Linux/macOS):

- **Python 3 (recommended):**
  ```bash
  python3 -m http.server 8000 --bind 127.0.0.1
  ```
- **Node.js (if installed):**
  ```bash
  npx serve -l 8000 .
  ```
- **PHP (if installed):**
  ```bash
  php -S 127.0.0.1:8000
  ```
- **VS Code:** Open the folder and click **Go Live** using the *Live Server* extension.

### Step 3 — Open in a web browser

Navigate to:

```text
http://localhost:8000
```

(or `http://127.0.0.1:8000`). Browse across all pages (`cfp.html`, `submission.html`, `committees.html`, `venue.html`, `keynotes.html`, `program.html`, `registration.html`).

### Step 4 — Verify edits and inspect errors

- After editing JSON, CSS, or JS files, perform a hard reload (`Ctrl + Shift + R` on Linux/Windows, `Cmd + Shift + R` on macOS) to avoid stale cached JSON.
- Open the browser **Developer Tools → Console / Network** tab to confirm all `data/*.json` requests return `200 OK` and contain valid JSON.

### Step 5 — Stop the local server

Return to the terminal and press `Ctrl + C`.

### Deployment

To deploy to production, upload the entire repository contents (excluding any local dev files) to the target static web server (e.g., `https://icec2027.scss.tcd.ie`). No server-side runtime or build command is required.

---

## Pending Sections & `[PROVISIONAL]` Checklist

The following items across the codebase are currently incomplete, marked `[PROVISIONAL]`, set to `coming-soon`, or populated with placeholders and must be finalised prior to launch:

### Site-Wide Configuration & Layout
- [ ] **Global under-construction banner** (`data/dates.json`): `underConstructionNotice.enabled` is currently `true` — set to `false` when ready.
- [ ] **Provisional contact email label** (`js/components.js`, line 162): Footer renders `Contact: icec2027-info@scss.tcd.ie [PROVISIONAL]` — confirm the official alias and remove `[PROVISIONAL]`.
- [ ] **Submission system metadata** (`data/site-config.json`): `conference.submissionSystemName` (`"Electronic Submission System (URL to be added)"`) and `conference.submissionUrl` (`"#track-guidelines"`) need the live submission platform details.
- [ ] **Coming-soon navigation states** (`data/site-config.json`): `keynotes`, `program`, and `registration` are set to `"status": "coming-soon"` (also mirrored in fallback defaults in `js/components.js`).

### Home Page (`index.html`, `css/styles.css`, `data/news.json`, `data/sponsors.json`)
- [ ] **Hero background image** (`index.html`, line 22 & `css/styles.css`, line 326): Currently uses a provisional background photo (`assets/images/trinity-virtual-background-6.jpg`). Confirm final official imagery and credits.
- [ ] **Important News** (`data/news.json` & `data/site-config.json`): Contains a single `[Sample Announcement]` entry and is hidden via `features.showNewsSection: false`. Replace with real announcements and enable when ready.
- [ ] **Sponsors** (`data/sponsors.json` & `assets/logos/sponsors/`): Intro text includes `[PROVISIONAL PLACEHOLDERS]`; all four entries (`Sponsor Alpha`, `Sponsor Beta`, `Dublin Research Lab`, `Interactive Studio`), their links (`"url": "#"`), and placeholder SVGs (`sponsor-1.svg`–`sponsor-4.svg`) must be replaced with confirmed sponsors and official logos.

### Dates & Call for Papers (`data/dates.json`, `cfp.html`)
- [ ] **Unannounced late notification dates** (`data/dates.json`): Three fields are currently `"To be announced"`:
  - `tracks.interactive-showcase.lateNotificationDate`
  - `tracks.student-competition.lateNotificationDate`
  - `tracks.doctoral-consortium.notificationDate`
- [ ] **Tentative deadlines wording** (`cfp.html`, line 26): Page header description still says `"tentative deadlines"` — update once all dates are locked.

### Submission Guidelines (`data/submission.json`)
- [ ] **Conference submission portal URL** (`generalPolicies.portals[1]`): `url` is `null` and `status` is `"URL to be added"`.
- [ ] **Ethics & Generative AI policy** (`generalPolicies.ethicsAndAI[3]`): Title is marked `"Ethics & Generative AI Disclosure [PROVISIONAL]"` — confirm final wording with the Steering/Organising Committee and remove `[PROVISIONAL]`.
- [ ] **ENTCOM submission steps link** (`tracks[0].fileTypes`, Journal Track): Contains the note `"ENTCOM Submission Steps URL to be added"`.

### Organisation & Committees (`data/committees.json`)
- [ ] **Unassigned committee chair roles** (currently `members: []`, rendering `"To be announced"`):
  - `Workshops Chair`
  - `Student Competition Chairs`
  - `Work-in-Progress Chairs`
  - `Doctoral Consortium Chairs`
- [ ] Confirm whether additional committees (e.g., full Programme Committee, Publicity/Proceedings/Local volunteers) will be added later.

### Venue & Travel (`venue.html`)
- [ ] **Top provisional banner** (`venue.html`, lines 31–33): Notes that exact lecture rooms and negotiated hotel rates are still to be announced.
- [ ] **Campus buildings** (`venue.html`, line 39): Sessions are described as `"provisionally planned across the Hamilton Building, O'Reilly Institute, and Arts Building"`.
- [ ] **Airport taxi fare estimate** (`venue.html`, line 75): Marked `(~€30–€45 [PROVISIONAL])`.
- [ ] **Accommodation & room blocks** (`venue.html`, line 81): Conference hotel recommendations marked `[PROVISIONAL]`.

### Keynotes (`keynotes.html`)
- [ ] **Entire page pending** (`keynotes.html`, lines 21–35): Marked `Coming Soon`; body states speaker biographies, talk titles, and abstracts for Day 1 and Day 2 plenary keynotes will be published after confirmation (`[PROVISIONAL]`).

### Programme & Schedule (`program.html`, `data/program.json`)
- [ ] **Entire schedule is a provisional preview** (`program.html`, lines 21–24 & `data/program.json`):
  - `statusMessage` marks it as a `"Provisional example schedule"`.
  - **Date discrepancy to fix:** The provisional example currently lists 3 days (`Mon, Oct 18` – `Wed, Oct 20, 2027 [PROVISIONAL]`), whereas the official conference runs 4 days (`26–29 October 2027`).
  - All keynote speakers (`[Speaker & Title TBA]`), session chairs (`[Programme Chair TBA]`, `Dr. [TBA]`, `Prof. [TBA]`), session titles (`[PROVISIONAL]`), rooms, and sample papers (`[Sample Paper 1]`–`[Sample Paper 5]`) must be replaced with the accepted programme.

### Registration (`registration.html`)
- [ ] **Entire page pending** (`registration.html`, lines 21–73):
  - Marked `Coming Soon` with a provisional banner stating fees in EUR (€) and payment portal link are pending.
  - All registration fee cells (`Full Registration (IFIP Member)`, `Full Registration (Non-Member)`, `Student Registration`, `Workshop / Single-Day Pass`) are set to `€ TBA` for both Early Bird and Regular tiers.
  - Payment portal link is not yet present.
  - Visa invitation letter instructions are marked `[PROVISIONAL]`.
