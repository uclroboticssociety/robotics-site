# Content Guide

How to add and maintain the site's content - events, workshops, hackathons, challenges, socials and projects - without touching a single `.astro` file. Only basic HTML, CSS and JavaScript required.

Setup, deployment, git and pull requests live in [README.md](../README.md). Start there if you haven't yet run `npm install` and `npm run dev`.

Using an AI coding agent? [`CLAUDE.md`](../CLAUDE.md) in the repo root holds its instructions and is loaded automatically (`AGENTS.md` is a symlink to the same file). Keep it in step with this guide when conventions change.

---

## Contents

1. [TLDR](#tldr)
2. [Repository map](#repository-map)
3. [How Astro's content layer works](#how-astros-content-layer-works)
4. [Add an event, workshop, hackathon or social](#add-an-event-workshop-hackathon-or-social)
5. [Frontmatter reference](#frontmatter-reference)
6. [Body syntax reference (blocks and markers)](#body-syntax-reference-blocks-and-markers)
7. [Add a project](#add-a-project)
8. [Add an achievement or notice](#add-an-achievement-or-notice)
9. [Working with images](#working-with-images)
10. [Common site edits](#common-site-edits)
11. [Known gaps](#known-gaps)
12. [Publishing checklist](#publishing-checklist)
13. [Troubleshooting](#troubleshooting)
14. [Handover checklist](#handover-checklist)

---

## TLDR

If you read nothing else in this file, read this page.

> **`main` is the live website**, and code changes need a pull request. Those rules and the git workflow live in [README → Read this first](../README.md#read-this-first). This page covers content only.

### Content rules

| ✅ Do | ❌ Don't |
|---|---|
| One folder per event, its photos inside it | Put images in `public/`, or borrow another event's folder |
| Put the folder in its academic year, named `Event Name Mon YYYY`: `2025-2026/Board Games Oct 2025` | Rename a live folder without adding its old URL to `public/_redirects` |
| Quote `date:` in ISO form, `"2026-02-14T18:00:00+00:00"` | Leave it unquoted, or write `14/02/2026` |
| Tag every event `workshop`, `hackathon`, `challenge` or `social` | Invent a tag, it lands in no sidebar category |
| Compress photos, zero-pad past 9 (`01.png`) | Commit 8 MB phone photos, or expect `10.png` after `9.png` |

### Adding an event is three steps

```bash
# 1. Make a folder named after the event, and drop your photos in it
mkdir "src/content/events/2025-2026/Line Following Workshop Feb 2026"
cp ~/Pictures/photo1.png "src/content/events/2025-2026/Line Following Workshop Feb 2026/1.png"
```

```markdown
<!-- 2. Create src/content/events/2025-2026/Line Following Workshop Feb 2026/index.md -->
---
title: "Line Following Workshop"
date: "2026-02-14T18:00:00+00:00"
location: "UCL East - Marshgate"
tags: ["workshop"]
---
/!!!
Build a line-following robot from scratch. No experience needed - we supply the kits.
!!!/

/!!!
[picture]"1.png"
!!!/
```

```bash
# 3. Check it, then ship it
npm run dev          # visit http://localhost:4321/events
npm run build        # must pass before you push
git add . && git commit -m "Add line following workshop" && git push   # on dev, not main
```

The page appears automatically at `/events/line-following-workshop-feb-2026`, in the Workshops sidebar, and in "Latest Events" - no code changes, no route to register, no list to update. The rest of this guide explains why that works and what else you can put in the page.

**Stuck?** Jump to [Troubleshooting](#troubleshooting) - it lists every error this setup produces, with the cause and the fix.

---

## Repository map

```
src/
├─ content/                  ← ALL editable content lives here
│  ├─ events/
│  │  └─ Board Games/        ← one folder per event
│  │     ├─ index.md         ← the text + frontmatter
│  │     ├─ 1.png            ← images used by that page
│  │     └─ 3.png
│  ├─ projects/
│  │  └─ VLA1/
│  │     ├─ index.md
│  │     ├─ 0.png            ← special: cover image on the /projects cards
│  │     └─ pdf_images/      ← subfolder used by [scroll_folder]
│  └─ achievements/
│     └─ Sumo Tournament Nov 2026/  ← one folder per achievement or notice
│        ├─ index.md
│        └─ 1.webp           ← the photo on the homepage carousel
│
├─ content.config.ts         ← defines the collections + required fields
├─ data/
│  ├─ events.ts              ← the 4 event categories (Workshops/Hackathons/…)
│  ├─ nav.ts                 ← navbar links
│  └─ footer.ts              ← footer links
├─ pages/                    ← one file = one URL
│  ├─ events.astro           ← /events listing page
│  ├─ events/[...slug].astro ← renders every individual event page
│  ├─ projects.astro
│  ├─ projects/[...slug].astro
│  └─ about/…                ← /about/mission, /about/committee, …
├─ components/               ← reusable UI (navbar, footer, events sidebar)
├─ layouts/Base.astro        ← <html> shell: head, navbar, footer
└─ styles/global.css

├─ assets/                   ← page photos (committee, advisors, mission, sponsors)
└─ data/                     ← committee, advisors, sponsors, nav, footer, site config

public/                      ← static files served as-is (logo.svg → /logo.svg)
scripts/pdf_to_images.py     ← helper: turn a PDF/slide deck into page images
```

**Where photos go.** Anything in `public/` is copied to the site byte-for-byte
and is **never compressed or resized**, so a 4 MB phone photo stays 4 MB for
every visitor. Only genuinely static files belong there - the favicon and the
logo. Photos belong in one of two places, both of which Astro optimises to webp:

- an event or project photo → that entry's own folder in `src/content/`
- a committee/advisor/mission/sponsor photo → `src/assets/`, listed in the
  matching file in `src/data/`
- a photo for the homepage carousel → that achievement's own folder in
  `src/content/achievements/` (see
  [Add an achievement or notice](#add-an-achievement-or-notice))

**Rule of thumb:** if you are adding *content*, you work in `src/content/`. If you are changing *how content looks*, you work in `src/pages/` or `src/components/`.

---

## How Astro's content layer works

Four ideas. Once these click, everything else is detail.

### 1. A collection is a folder of Markdown, treated as a database table

`src/content.config.ts` declares two collections, `events` and `projects`:

```ts
const events = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/events" }),
  schema: z.object({
    title: z.string(),
    date: z.string(),
    location: z.string().optional(),
    signup_url: z.string().url().optional(),
    tags: z.array(z.string()).optional(),
    countdown: z.boolean().optional(),
    countdown_units: z.array(z.enum(["days", "hours", "minutes", "seconds"])).optional(),
  }),
});
```

- **`loader: glob(...)`** - "every `.md` file anywhere under `src/content/events` is a row in this table." `**/*.md` means *any depth*, so `Board Games/index.md` counts, and so would `Board Games/day-two.md`.
- **`schema`** - the required shape of each row's frontmatter. This is a *contract*, and it's the single most useful thing here: if you typo `titel:` or forget `date:`, the build **fails with a message naming your file**, instead of silently publishing a broken page.

### 2. Frontmatter is the structured data; the body is the prose

Every entry file has two parts:

```markdown
---
title: "Board Games"          ← frontmatter: machine-readable, validated by the schema
date: "2025-10-29T13:00:00+00:00"
tags: ["social"]
---
Everything after the closing --- is the body: the human-readable page content.
```

Frontmatter is what the site can *sort, filter and group by*. The body is what the visitor reads.

### 3. The folder name becomes the URL

Astro turns each entry's path into an **id**, and the id becomes the URL. Spaces and capitals get slugified, and `index` is dropped:

| File | id | Live URL |
|---|---|---|
| `events/2025-2026/Board Games Oct 2025/index.md` | `board-games-oct-2025` | `/events/board-games-oct-2025` |
| `events/2026-2027/CV Roast Oct 2026/index.md` | `cv-roast-oct-2026` | `/events/cv-roast-oct-2026` |
| `events/Film Night - The Iron Giant/index.md` | `film-night---the-iron-giant` | `/events/film-night---the-iron-giant` |
| `projects/VLA1/index.md` | `vla1` | `/projects/vla1` |

Note the triple dash in the third row: ` - ` in a folder name becomes `---`. **Name folders without dashes or punctuation** (`Film Night The Iron Giant Nov 2025`) to get clean URLs; dots are dropped too, so `10.26` becomes `1026`. The pretty name shown on the page comes from `title:` anyway.

**Event folders are named `Event Name Mon YYYY`**, using the month and year of the event's `date:` (`Sumo Robot Nov 2026`). The date keeps repeat events apart (next year's Board Games gets its own URL) and shows in the sidebar.

**Each event folder sits inside its academic-year folder**, `2025-2026/`, `2026-2027/` and so on. Academic years run September to August, so an October 2026 event goes in `2026-2027/` and a March 2026 one in `2025-2026/`. At the start of a new year, just create the next folder. The year folder is **left out of the URL** (see `src/content.config.ts`), which is why the table above has no year in the live URLs. It also means moving an event to a different year folder never breaks a link; only renaming the event's own folder does.

> **Renaming a folder changes the URL and breaks any link already shared on socials such as Instagram or Discord.** Prefer getting the name right first time. If you must rename, add the old URL to `public/_redirects` in the same commit, both with and without the trailing slash, so old links forward to the new page:
>
> ```
> /events/board-games /events/board-games-oct-2025/ 301
> /events/board-games/ /events/board-games-oct-2025/ 301
> ```
>
> Never remove a line from that file. Redirects only run on Cloudflare, so check them on the pull request's preview URL, not with `npm run dev`.

### 4. One template renders all of them

`src/pages/events/[...slug].astro` is a **dynamic route**. The `[...slug]` in the filename means "this file handles many URLs". Its `getStaticPaths()` asks the collection for every entry and generates one static HTML page per entry at build time:

```ts
export async function getStaticPaths() {
  const allEvents = await getCollection("events");
  return allEvents.map((event) => ({ params: { slug: event.id } }));
}
```

That's why adding a Markdown file is genuinely all you have to do. The listing page (`events.astro`) uses the same `getCollection("events")` call to build the sidebar and the "Latest Events" cards.

**Where an event shows up, and what controls it:**

| Where | Controlled by |
|---|---|
| Its own page `/events/<slug>` | the folder/file existing at all |
| Sidebar category (Workshops / Hackathons / Challenges / Socials) | `tags:` |
| Label shown in that sidebar list | the **folder name** (not `title:`) |
| Heading on the page itself | `title:` |
| Order within the sidebar, and "Latest Events" | `date:`, newest first |

---

## Add an event, workshop, hackathon or social

Events, workshops, hackathons, challenges and socials are **all the same kind of entry**. The only thing that makes a workshop a workshop is its `tags:` value.

### Step 1 - create the folder

```bash
mkdir "src/content/events/2025-2026/Arduino Bootcamp Mar 2026"
```

Name it in plain words. Avoid dashes, slashes, emoji and `&` (see the URL table above).

### Step 2 - create `index.md`

```markdown
---
title: "Arduino Bootcamp"
date: "2026-03-05T18:00:00+00:00"
location: "UCL East - One Pool Street"
signup_url: "https://forms.gle/abc123"
tags: ["workshop"]
---
/!!!
A two-hour crash course in microcontrollers. Bring a laptop, we bring the boards.
!!!/
```

Pick **one** tag from this list - it decides the sidebar category:

| Tag | Category shown on the site |
|---|---|
| `"workshop"` | Workshops |
| `"hackathon"` | Hackathons |
| `"challenge"` | Challenges |
| `"social"` | Socials |

Any other tag is accepted by the schema but maps to no category, so the event will have a page and appear in "Latest Events" but **won't show in the sidebar**. If you genuinely need a new category, see [Common site edits](#common-site-edits).

### Step 3 - add images

Drop image files **in the same folder as `index.md`** and reference them by bare filename:

```
src/content/events/2025-2026/Arduino Bootcamp Mar 2026/
├─ index.md
├─ 1.png
└─ 2.png
```

```markdown
/!!!
[picture]"1.png"
!!!/
```

### Step 4 - check it locally

```bash
npm run dev     # look at /events and /events/arduino-bootcamp-mar-2026
npm run build   # must finish without errors before you push
```

### Step 5 - publish

```bash
git add .
git commit -m "Add Arduino Bootcamp event"
git push
```

Run through the [Publishing checklist](#publishing-checklist) first.

### Announcing an event before it happens

Same file, future `date:`, and a short body - the codebase convention is literally `coming soon...` (see `src/content/events/CAD Workshop/index.md`). Future-dated events sort to the top of "Latest Events". After the event, come back and replace the body with a write-up and photos.

### Multiple pages for one event

Because the loader pattern is `**/*.md`, a folder can hold more than one page. `Hackathon 2026/index.md` plus `Hackathon 2026/results.md` gives you `/events/hackathon-2026` **and** `/events/hackathon-2026/results`, both sharing the folder's images. Each file needs its own complete frontmatter.

---

## Frontmatter reference

### Events collection (`src/content/events/**/*.md`)

| Field | Required | Type | Notes |
|---|---|---|---|
| `title` | yes | string | Heading on the page and on the "Latest Events" card |
| `date` | yes | string | **ISO 8601, in quotes**: `"2026-03-05T18:00:00+00:00"`. Use `+00:00` in winter, `+01:00` during BST |
| `location` | no | string | Rendered next to a location-pin icon |
| `signup_url` | no | string | Must be a **valid URL** if present, or the build fails. Currently stored but not displayed anywhere - see [Known gaps](#known-gaps) |
| `tags` | no | array of strings | Drives the sidebar category. Use exactly one of the four tags above |
| `countdown` | no | boolean | Only matters for whichever event is currently featured on the homepage ("Next event" panel). Set `false` to hide the countdown even though the event is upcoming |
| `countdown_units` | no | array of strings | Only matters for the featured event. Restricts the countdown to some of `"days"`, `"hours"`, `"minutes"`, `"seconds"` - e.g. `["days", "hours"]`. Omit to show all four |

### Achievements collection (`src/content/achievements/**/*.md`)

| Field | Required | Type | Notes |
|---|---|---|---|
| `title` | yes | string | Headline on the homepage carousel and the achievements page |
| `date` | yes | string | ISO 8601, in quotes, like events. Sets the order (newest first); only the month and year are shown |
| `summary` | yes | string | One line under the title on the homepage carousel. Keep it under ~120 characters |
| `kind` | no | `"achievement"` \| `"notice"` | Defaults to `"achievement"`. Only changes the label on the slide |
| `featured` | no | boolean | Defaults to `true`. Set `false` to keep the entry on `/achievements` but take it off the homepage carousel |
| `link` | no | string | A button on the achievements page: a site path (`"/events/sumo-robot-nov-2026"`) or a full URL, which opens in a new tab |
| `link_label` | no | string | The button's text. Defaults to "Find out more" |

### Projects collection (`src/content/projects/**/*.md`)

| Field | Required | Type | Notes |
|---|---|---|---|
| `title` | yes | string | Card title and page heading |
| `summary` | yes | string | Required by the schema - the build fails without it. Not displayed on the cards today |
| `status` | no | `"active"` \| `"paused"` \| `"completed"` | Defaults to `"active"`. Sorts the cards: active → paused → completed |
| `lead` | no | string | Shown as "Lead: …" on the card |
| `repo` | no | string | Must be a valid URL. Not displayed today |

**Frontmatter tips**

- Always **quote strings**, especially dates and anything containing `:` or `#`.
- `tags` is a list, even with one item: `tags: ["social"]`.
- Indentation is meaningful - YAML hates stray tabs. Use spaces.
- The opening and closing `---` must each be alone on their own line, with the opening one on **line 1**.

---

## Body syntax reference (blocks and markers)

> **Important:** the event and project pages do **not** use standard Markdown rendering. They use a small custom parser in `src/pages/events/[...slug].astro` (and its projects twin). It supports a deliberately narrow syntax. Anything not on this page will render as literal text.

### The `/!!! … !!!/` block

Every piece of content sits inside a block:

```markdown
/!!!
This is one block. It renders as one visual group with spacing around it.
!!!/

/!!!
This is a second block.
!!!/
```

Think of a block as a section. Blocks are how the page gets its rhythm and vertical spacing - use several short blocks rather than one giant one. Content outside any block still renders, but you lose that spacing.

### Text formatting supported inside a block

**Standard Markdown works.** Text inside a block goes through the same Markdown processor Astro uses for any `.md` file, so headings, `**bold**`, `*italic*`, `[links](https://example.com)`, bullet and numbered lists, nested lists, `> blockquotes`, tables, `` `inline code` ``, code fences, `~~strikethrough~~`, `---` rules and emoji all behave the way they do everywhere else. If you know Markdown, you already know this.

Four things are worth knowing on top of that:

**1. `#` and `##` both give the same size heading.** The page already has its `h1` - the event or project title at the top - and a page should only ever have one. So a `#` in the body is treated as `##`. Below that everything is normal: `###` and `####` step down as you would expect.

**2. Images use `[picture]`, not `![]()`.** A Markdown image is the one thing that genuinely does not work. `![alt](1.png)` produces a link relative to the page address rather than to the entry's folder, so the picture will not load and you get a broken image with no warning. Every image marker in this guide (`[picture]`, `[scroll]`, `[scroll_folder]`) exists precisely to look the file up in the right place.

**3. `---` needs a blank line above it.** In Markdown, a line of text with `---` directly underneath means "make that line a heading", not "draw a rule". So write this:

```markdown
Some text.

---

More text.
```

If you leave out the blank line, "Some text." silently becomes a heading.

**4. The `/!!! … !!!/` blocks and the `[…]` markers are unchanged.** They are not Markdown and are not affected by any of the above - they are still how you place images, carousels, PDFs, spacing and the side-by-side layouts. Markdown handles the words; the markers handle the layout.

Raw HTML also passes straight through, but prefer Markdown - it is what the next person will expect to find in the file.

### `[picture]` - a single image

```markdown
/!!!
[picture]"1.png"
!!!/

/!!!
[picture]"3.png"(50%)      ← optional width, centred
!!!/
```

**Two `[picture]` markers in a row become a side-by-side pair:**

```markdown
/!!!
[picture]"1.png"[picture]"2.png"
!!!/
```

Alt text is generated from the filename (`maze-final-run.png` becomes "maze final run"), so descriptive filenames are better for accessibility than `3.png` - but see the sorting caveat under [Working with images](#working-with-images).

### `[scroll]` - a horizontal photo carousel

Wrap several `[picture]` markers in `[scroll](…)`:

```markdown
/!!!
[scroll]([picture]"1.png"[picture]"2.png"[picture]"3.png")
!!!/
```

Renders a swipeable, snap-scrolling strip. Best for 3+ photos from the same event.

It moves on its own, advancing one photo every 5 seconds, and stops as soon as the reader hovers it, tabs to it, scrolls it themselves, or scrolls it off the screen - so it never fights someone trying to look at one picture. Readers who have turned on "reduce motion" in their operating system get a strip that never moves by itself. There is nothing to switch on, and no way to turn it off from Markdown.

Readers can also move it by hand. Back and forward arrows appear over the photo when the mouse is over it, and are always on show on a phone or tablet. Both ends wrap around, so the arrows never dead-end. This is automatic - there is no syntax for it.

For a single photo use `[picture]` instead - it keeps the picture's real proportions, where `[scroll]` crops every slide to a 16:9 letterbox.

### `[scroll_folder]` - carousel of a whole subfolder

```markdown
/!!!
[scroll_folder]"pdf_images"(80%)
!!!/
```

Every image inside `<entry folder>/pdf_images/` becomes a slide, **sorted alphabetically by filename**. Perfect for slide decks converted to images. The `(80%)` width is optional. It advances on its own and pauses exactly like `[scroll]` above.

### Text beside media (automatic split layout)

If a `[scroll]`, `[scroll_folder]` or a single `[picture]` is **immediately followed by, or preceded by, a text block**, the two are laid out side by side in a two-column grid:

```markdown
/!!!
[scroll]([picture]"1.png"[picture]"2.png")
The carousel sits on the left, this paragraph on the right.
!!!/

/!!!
This paragraph sits on the left, the carousel on the right.
[scroll]([picture]"3.png"[picture]"4.png")
!!!/

/!!!
[picture]"5.png"
The photo sits on the left, this paragraph on the right.
!!!/
```

Whichever comes first in the file goes on the left. A single `[picture]` keeps its natural proportions in this layout (no forced crop) - use it over `[scroll]` for one image; `[scroll]`/`[scroll_folder]` still force a 16:9 crop, which is fine for a carousel but not for a single photo. The optional `(NN%)` width still works on the picture in this layout, same as everywhere else.

### `[pdf]` - embed a PDF

```markdown
/!!!
[pdf]"handbook.pdf"(90%)
!!!/
```

Embeds the PDF in an iframe, 70vh tall, from the entry's own folder. Mobile browsers handle embedded PDFs poorly - for slide decks, prefer converting to images and using `[scroll_folder]` (see [Turning a PDF or slide deck into images](#turning-a-pdf-or-slide-deck-into-images)).

### `[space]` - vertical spacing

```markdown
/!!!
[space]"40px"
!!!/
```

Any CSS length works (`40px`, `4rem`, `10vh`).

### A realistic full example

```markdown
---
title: "Maze Robot Challenge"
date: "2026-02-20T14:00:00+00:00"
location: "UCL East - Marshgate"
tags: ["challenge"]
---
/!!!
## The Challenge
Teams had ninety minutes to get an autonomous robot through a maze it had never seen before.
!!!/

/!!!
[scroll]([picture]"1.png"[picture]"2.png"[picture]"3.png")
Six teams entered. Two finished. One caught fire - in a good way.
!!!/

/!!!
## What teams built
- **Wall followers** - simple, reliable, slow
- **Mapping bots** - ambitious, occasionally brilliant
!!!/

/!!!
[picture]"14.png"(70%)
!!!/
```

---

## Add a project

Projects work exactly like events, with a different schema and one extra convention.

```bash
mkdir "src/content/projects/RoboArm"
```

```markdown
---
title: "Robotic Arm Build"
summary: "A 6-DOF arm built from scratch by the hardware team"
status: "active"
lead: "Ada Lovelace"
---
/!!!
What we're building and why.
!!!/

/!!!
[scroll_folder]"build_photos"(80%)
!!!/
```

**The `0.png` convention:** the `/projects` listing page looks for a file named exactly **`0.png`** in the project folder and uses it as the card's cover image. Without it, the card shows a grey `[ project image ]` placeholder. Always add one.

The body syntax is identical to events. The projects sidebar currently has a single hard-coded "VLA" category in `src/pages/projects.astro` and `src/pages/projects/[...slug].astro` - every project is listed under it regardless of content.

---

## Add an achievement or notice

The large carousel at the top of the homepage shows the society's achievements (a competition result, a milestone) and notices (a new space, applications opening). Each slide links to its full write-up on [`/achievements`](https://uclrobotics.com/achievements), which lists every entry.

```bash
mkdir "src/content/achievements/Sumo Tournament Nov 2026"
```

Put one photo in the folder (landscape, compressed as in [Format and size](#format-and-size)), then create `index.md`:

```markdown
---
title: "Winners of the London sumo robot tournament"
date: "2026-11-06T19:00:00+00:00"
kind: "achievement"
summary: "Our team beat twelve universities with a fully autonomous sumo robot."
link: "/events/sumo-robot-nov-2026"
link_label: "See the event"
---

Two or three short paragraphs: what happened, who was involved and why it matters.
```

- **The body is ordinary Markdown** - `**bold**`, `[links](https://…)`, `- lists` and `## headings` all work. The `/!!! … !!!/` blocks and `[picture]` markers used on event pages do **not** apply here.
- **The homepage shows the six newest featured entries.** Older ones stay on `/achievements`. To take one off the homepage early, set `featured: false`.
- **The first image in the folder is the photo**, cropped from its centre to fit the carousel. Without one, the slide shows a violet gradient.
- **The folder name becomes the link** (`/achievements#sumo-tournament-nov-2026`). Renaming it breaks links people have already shared.
- Adding an achievement does **not** add a page to the build count - they all share `/achievements`.

---

## Working with images

### Format and size

Content images live in Git, and the repo already carries roughly 56 MB of them. Keep it under control:

- **Resize to max ~1600px wide** before committing. Phone photos are 4000px+ and nobody needs that.
- **Prefer `.webp`** (supported alongside `png/jpg/jpeg/gif/svg`) - typically 30–50% smaller than PNG.
- Compress with [Squoosh](https://squoosh.app/) (browser, no install) or:
  ```bash
  # ImageMagick: resize + compress a whole folder in place
  mogrify -resize '1600x1600>' -quality 82 *.png
  ```
- Photos of members: check they're happy to appear on a public site before publishing.

### Naming and ordering

`[scroll_folder]` sorts filenames **alphabetically, not numerically**. So:

```
1.png, 2.png, … 10.png, 11.png   →  wrong order: 1, 10, 11, 2, 3, …
01.png, 02.png, … 10.png, 11.png →  correct order: 01, 02, … 10, 11
```

**Zero-pad any sequence that reaches double digits.** (For `[scroll]` and `[picture]` you list the files explicitly, so order is whatever you write.)

### Where images can live

Images must sit **in the entry's own folder** (or a subfolder of it, for `[scroll_folder]`). An image in a different event's folder won't resolve - you'll see a dashed *"Image not found: x.png"* box on the page. Committee, advisor, mission and sponsor photos go in `src/assets/` and are listed in `src/data/`. Only the logo and favicon belong in `public/`, referenced with a leading slash: `/logo.svg`.

### Turning a PDF or slide deck into images

`scripts/pdf_to_images.py` converts a PDF into numbered PNGs, ready for `[scroll_folder]`:

```bash
pip install pdf2image        # plus poppler: `brew install poppler` / `sudo dnf install poppler-utils`
```

Open the script, set the three variables at the top, then run it:

```python
PDF_PATH   = "src/content/projects/RoboArm/slides.pdf"
OUT_DIR    = "src/content/projects/RoboArm/slide_images"
OUT_PREFIX = ""          # output is 1.png, 2.png, …
```

```bash
python3 scripts/pdf_to_images.py
```

Then reference the folder: `[scroll_folder]"slide_images"(80%)`. Delete the source PDF afterwards unless you also want it embedded - no need to store both in Git.

---

## Common site edits

These touch `.astro` and `.ts` files rather than content, but they're small and safe.

### Add or edit a navbar link

`src/data/nav.ts` - an array of `{ href, label }`, with optional `children` for a dropdown:

```ts
{ href: "/events", label: "Events" },
{
  href: "/about/mission",
  label: "About",
  children: [
    { href: "/about/mission", label: "Mission" },
    { href: "/about/committee", label: "Committee" },
  ],
},
```

Footer links live in `src/data/footer.ts`.

### Edit the event category descriptions

`src/data/events.ts` holds the four categories - emoji, title and description text used by the sidebar. Changing a `description` or `emoji` here is safe.

### Change the homepage carousel

The large carousel at the top of the homepage shows achievements and notices, not a folder of photos. To change what it shows, add, edit or un-feature entries as described in [Add an achievement or notice](#add-an-achievement-or-notice). Each slide stays up for 6 seconds (the `interval` on the `<Carousel>` in `src/pages/index.astro`).

The photos in `src/assets/hero/` were the homepage's earlier photo gallery. Nothing uses them any more; they are kept so a photo can be copied into an achievement folder.

### Edit a committee member

`src/data/committee.ts` holds the `committee` array (rendered on the homepage and `/about/committee`, both through `src/components/ui/MemberTile.astro`). Each `Member` is `{ name, role, photo?, linkedin? }`:

- `photo` is a path relative to `src/assets`, e.g. `"committee/1.jpg"` - see "Where images can live" above. Omit it and the tile falls back to the member's initials.
- `linkedin` is a full profile URL. Set it and the whole tile becomes a link with a LinkedIn badge in the photo's corner; omit it (or leave it `undefined`) for a plain, non-linking tile with no badge. Only publish a member's real profile URL with their consent, the same as with their photo.

### Add a fifth event category

This one touches code. You need to, consistently:

1. Add an entry to `initiatives` in `src/data/events.ts` (new `id` and `tag`, and add both to the union types).
2. Add a `.filter()` and `recentByInitiative` entry in **both** `src/pages/events.astro` and `src/pages/events/[...slug].astro`.
3. Add the tag to `tagLabels` in both files.

The filtering logic is duplicated between those two files - change both, or the sidebar will disagree with itself.

### Add a normal (non-collection) page

Create a `.astro` file under `src/pages/`; `src/pages/alumni.astro` becomes `/alumni`. Copy the structure of `src/pages/about/mission.astro` and wrap your content in `<Base title="…">`. Then add it to `nav.ts`.

---

## Known gaps

Honest list of things declared but not wired up, in case you were counting on them:

- `signup_url` (events) and `repo` (projects) are validated and stored, but **never rendered**. Adding a "Sign up" button to the event page template would be a good first code contribution.
- `summary` (projects) is required but not shown on the project cards.
- `src/pages/contact.astro` still posts to the placeholder endpoint `https://formsubmit.co/your@email.com`, and the `<noscript>` fallback lists `robotics@university.edu`. Both need the society's real addresses before the contact form does anything.

---

## Publishing checklist

Before you push:

- [ ] `npm run build` passes
- [ ] Checked the page in `npm run dev`, including on a narrow window (mobile layout)
- [ ] Images compressed, and zero-padded if numbered past 9
- [ ] Frontmatter `date` is the real event date, in quotes, ISO format
- [ ] `tags:` puts it in the right sidebar category
- [ ] No placeholder text left (`https://forms.gle/xxxx`, `coming soon...`) unless intentional

Branching, PRs and merging: [README → Git workflow](../README.md#git-workflow-and-pull-requests).

---

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Build fails: `[InvalidContentEntryDataError] events → <slug> data does not match collection schema` followed by `title: Required` | A required frontmatter field is missing or misspelled. The error names the file path and every offending field |
| Same error, but `signup_url: Invalid URL` | `signup_url` or `repo` isn't a full URL - it needs `https://` |
| Dashed box: *"Image not found: 2.png"* | The file isn't in the entry's own folder, the extension is wrong (`.PNG` vs `.png`), or the name is misspelled. Filenames are case-sensitive on the deploy server even if your laptop is forgiving |
| Dashed box: *"PDF not found"* | Same, for `[pdf]` |
| Event page exists but nothing in the sidebar | `tags:` is missing, misspelled, or not one of the four recognised tags |
| Carousel photos in the wrong order | Alphabetical sorting - zero-pad the filenames (`01.png`) |
| `[picture]"1.png"` appears as literal text | It's outside a `/!!! … !!!/` block, or the quotes are curly “smart quotes” from Word or Notion. Use straight `"` quotes |
| A Markdown link or italic renders as raw characters | Not supported by the custom renderer - see [Body syntax](#body-syntax-reference-blocks-and-markers) |
| Sidebar shows a different name than the page heading | Sidebar uses the **folder name** (with its month and year), the heading uses `title:`. To change the sidebar label, rename the folder and add a redirect - see [the folder name becomes the URL](#3-the-folder-name-becomes-the-url) |
| Page works locally but not live | You committed but didn't push, or the Cloudflare build failed - check the Cloudflare Pages dashboard |
| Weird stale behaviour in dev | Stop the server, then `rm -rf .astro dist node_modules/.vite`, `npm install`, `npm run dev` |

**Always run `npm run build` before pushing.** Every schema error above is caught locally in about ten seconds, versus a failed deploy and a broken site.

---

## Handover checklist

When the committee changes over, the outgoing web officer should confirm the incoming one has:

- [ ] GitHub access to `uclroboticssociety/robotics-site` (admin for at least one person)
- [ ] Cloudflare account access (Pages project **and** DNS zone)
- [ ] Namecheap login, plus a note of the **domain renewal date** and who pays for it
- [ ] Access to whoever controls the society Google account (the `forms.gle` sign-up links point there)
- [ ] Walked through adding one real event end to end, together, using this guide
- [ ] Read [Known gaps](#known-gaps) so nothing surprises them
- [ ] Read [README → Git workflow and pull requests](../README.md#git-workflow-and-pull-requests) - especially that `main` is the live site, and that milestones are marked with git tags rather than `VX` commit messages
- [ ] Tag the handover commit (`git tag -a v<n> -m "Handover to <name>, <year>"`) so there's a clean before/after point if anything breaks

---

Back to [README.md](../README.md) for setup, deployment and infrastructure.
