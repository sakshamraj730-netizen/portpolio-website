# Your portfolio site

A single-file portfolio for a video editing studio: dark cinematic design, bilingual
(English / 繁體中文), filterable work grid, showreel modal, services, process, about card
and a contact form that opens the visitor's email app.

Everything lives in `index.html`. No build step, no dependencies — double-click it to open.

---

## 1. Put in your details

Open `index.html` in any editor and scroll to the bottom. Find:

```js
const CONFIG = {
  agency: "Plix Media",
  founder: "Saksham Raj",
  portrait: "",
  email: "sakshamraj@plixmedia.online",
  line: "Saksham Raj",
  lineUrl: "https://line.me/ti/p/qbdxYzNVYS",
  showreel: "https://drive.google.com/file/d/1eT1zXMOcHR6Wm811wQ-yNKU75B9NwHuW/view",
  works: [ ... ]
};
```

Change these first:

| Field | What it does |
| --- | --- |
| `agency` | Your agency name — updates the logo, footer and copyright |
| `founder` | Name on the About card + monogram initials |
| `portrait` | Optional photo, e.g. `"images/me.jpg"` (leave `""` for the initials card) |
| `email` | Contact email + where the form sends |
| `line` | Your LINE ID |
| `lineUrl` | Optional `https://line.me/ti/p/...` link — makes the LINE ID clickable |
| `showreel` | YouTube / Vimeo / MP4 link for the hero showreel |

Then update the copy in the page itself:

- Hero headline + intro — search for `heroTitle`
- About paragraphs — search for `about__statement`
- Stats (`240+`, `12h`, `38M+`, `100%`) — search for `stat__num`
- Testimonials — search for `quotes` (the three quotes are samples — replace them with real ones or delete the section)
- Section notes and service descriptions — all have `data-en` / `data-zh`

---

## 2. Add your videos

Each project is an object inside `CONFIG.works`:

```js
{
  title: "Night Market Run",
  client: { en: "Food & travel", zh: "美食旅遊" },
  cat: "reels",                 // reels | youtube | ads | motion
  year: "2026",
  spec: "9:16 · 0:42",          // shown on the card
  video: "",                    // <-- your video link goes here
  poster: "",                   // optional still image
  tone: "t1"                    // t1–t6 colour treatment
}
```

### YouTube (easiest)

Paste any normal YouTube link:

```js
video: "https://www.youtube.com/watch?v=YOUR_ID"
```

The card thumbnail is pulled from YouTube automatically, and the card opens the video
in a pop-up player. Same for `youtu.be/...`, Shorts and live links.

### Vimeo

```js
video: "https://vimeo.com/123456789"
```

Vimeo does not expose thumbnails without an API key, so also add a still:

```js
poster: "images/my-project.jpg"
```

### Self-hosted web copies (used by this site)

Each project plays a compressed 720p copy from `videos/web/` with the browser's own
player — small controls, autoplay, fullscreen and picture-in-picture all work, and no
third-party branding appears over the video.

```js
poster: "images/night-market.jpg",
web: "videos/web/night-market-run.mp4",
driveUrl: "https://drive.google.com/file/d/FILE_ID/view" // fallback + original
```

- `web` is what the visitor plays. If it fails to load, the modal falls back to the
  Drive preview automatically.
- `driveUrl` keeps the untouched master and is the fallback player.
- Masters stay in `videos/` locally and are **not** uploaded (see `.gitignore`); only
  `videos/web/*.mp4` is committed.

Encoding recipe used for the web copies (720p, two-pass, ~750 kbps):

```
ffmpeg -i master.mp4 -vf "scale=720:1280:force_original_aspect_ratio=decrease" \
  -c:v libx264 -preset fast -b:v 750k -pass 1 -passlogfile pass -an -f mp4 NUL
ffmpeg -i master.mp4 -vf "scale=720:1280:force_original_aspect_ratio=decrease" \
  -c:v libx264 -preset fast -b:v 750k -pass 2 -passlogfile pass \
  -profile:v high -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart out.mp4
```

Landscape work uses `scale=1280:720`; the 7-minute showreel uses 500k.

### Local file (MP4 / WebM / MOV)

1. Drop the file into `videos/web/`, e.g. `videos/web/night-market.mp4`.
2. Point the project at it:

```js
web: "videos/web/night-market.mp4",
poster: "images/night-market.jpg"
```

Tip: keep each file under ~25 MB and export H.264 with `+faststart` so playback starts
instantly.

### Add more projects

Copy a whole `{ ... }` block, paste it, and change the fields. The grid handles any
number of projects. Use `tone: "t1"` … `"t6"` to rotate the poster colours.

### Showreel

Set `showreelWeb: "videos/web/showreel.mp4"` and the hero card gets the play button and
the pop-up player. `showreel` keeps the Drive link used as the fallback.

---

## 3. Bilingual (EN / 繁中)

The site ships in two languages: **English** and **Traditional Chinese (Taiwan)**.
Every string is stored once, in English, and translated from `i18n/*.json`.

```html
<h2 data-en="Cuts built to <em>perform</em>." data-zh="為成效而<em>剪</em>。">
```

The `data-en` attribute is the lookup key, so it must match the English string in
`i18n/keys.json` exactly. Project titles stay as-is; client names and categories are
translated inside `CONFIG.works`.

The visitor's choice is remembered in their browser and is **auto-detected on first
visit**: any `zh-*` browser language gets Traditional Chinese, everything else gets
English. The globe button in the header switches between the two.

### Adding another language

1. Add the locale to `LANGS` in the build script, and a `<code>.json` file in `i18n/`
   with the same 121 keys.
2. Rebuild `i18n.js`, then reload the site.

The header menu is generated from that language list, so no HTML change is needed.

---

## 4. Colours, type and layout

At the top of the `<style>` block:

```css
:root{
  --accent: #2f6bff;   /* main accent */
  --ink:    #05070d;   /* background   */
  --paper:  #eef2fb;   /* text         */
}
```

Change `--accent` to reskin the whole site. Fonts are Space Grotesk, Instrument Serif
and Noto Sans TC (loaded from Google Fonts). If there is no internet connection the
site falls back to system fonts and still works.

---

## 5. Publish it

Pick one — all are free for a static site:

- **Netlify Drop** — go to <https://app.netlify.com/drop>, drag the whole
  `portfolio-site` folder onto the page. Done.
- **GitHub Pages** — push the folder to a repo, then Settings → Pages → deploy from
  the `main` branch.
- **Vercel** — `vercel` in the folder, or import the repo at vercel.com.

After deploying, put the URL into your outreach email template (the one in your vault)
and into `CONFIG` nowhere — it's just for sharing.

---

## 6. Before you send it to clients

- [ ] Replace agency name, founder name, email and LINE ID
- [ ] Add at least 3 real videos (YouTube links are fastest)
- [ ] Replace the 3 sample testimonials with real quotes, or delete that section
- [ ] Update the stats to real numbers (or soften them)
- [ ] Add your portrait (`CONFIG.portrait`) or keep the initials card
- [ ] Check the site on your phone
- [ ] Update the page `<title>` and `<meta name="description">` with your agency name

---

## File map

```
portfolio-site/
├─ index.html          ← the entire site (edit CONFIG near the bottom)
├─ README.md           ← this file
├─ videos/             ← drop local MP4/WebM files here
└─ images/             ← drop posters / portrait / logos here
```
