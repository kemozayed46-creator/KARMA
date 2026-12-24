# Karma gallery

Static gallery for the Karma Telegram Mini App. No build step, no backend, no dependencies: GitHub Pages serves these files exactly as they are.

```
index.html          the page
items.json          the list of work — this is the only file you edit
assets/style.css    the look
assets/app.js       reads items.json and draws the cards
assets/covers/      cover images
assets/files/       the video files
```

## Add work

The quick way: open `admin.html` on your site (for example `https://YOUR-USERNAME.github.io/karma/admin.html`). Fill in one item, press Add item, then download `items.json` and upload it over the old one. The page itself lists the three steps, and it never drops the items already in the file.

The same thing by hand:

1. Put the cover in `assets/covers/` and the video in `assets/files/`.
2. Open `items.json` and add one object to a section's `items` list:

```json
{
  "name": "Clip name",
  "description": "One line about it.",
  "cover": "assets/covers/clip-name.jpg",
  "download": "assets/files/clip-name.mp4",
  "link": ""
}
```

- `cover` — an image in `assets/covers/`, 16:9 looks best. Leave it empty and the card draws its own tile from the item's initials.
- `download` — a file in `assets/files/` or a full https link. Draws the Download button.
- `link` — optional. Draws the Open button (YouTube, Drive, anywhere).
- `placeholder: true` — marks demo content. Delete those items when real work goes in.
- `anime` — optional. The anime the item belongs to, written exactly as you want it shown; nothing is renamed or title-cased. When your items carry more than one anime, a filter row appears above the work. With one anime, or none, the row stays hidden.
- `fps` — the frame rate, measured from the video file itself, never typed. The sheet shows it as its own line, and hides it when the field is missing. See below.
- `info` — optional, and yours to write. The rows shown when the card is tapped. Any keys you want; leave one out and it simply is not shown. These four are the suggested set:

```json
"info": {
  "Twixtor name": "Name the shot here",
  "Source": "Anime, episode, timestamp",
  "Speed": "For example 40%",
  "Notes": "Anything worth saying about it"
}
```

Tapping a card opens the item with its cover, name, description, the info rows and the same Download button. The filter row and the section tabs work together: the tabs pick the kind of work, the anime chips narrow within it, and every count on the page follows what is currently shown. An item with no `info` still opens and still downloads. Values are shown exactly as written, in the order you write them.

### Frame rate comes from the file

`fps` is not something you type. When a clip is added, the file is read and its real frame rate goes into `fps` as a number:

```
ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate -of csv=p=0 clip.mp4
```

That prints `60/1` or `24000/1001`. Divide the pair and write the number, so `60/1` becomes `60` and `24000/1001` becomes `23.976`. The page then shows `Frame rate 60 fps` in the item, and an item without the field simply has no frame rate line. There is no second place to type a frame rate: it is not one of the info keys.

Commit the change and the site updates in about a minute. A section with no items shows an empty state rather than disappearing.

The header counts (items, sections, placeholders) and the tab counts are read from `items.json`, so they look after themselves.

## Publish on GitHub Pages, once

1. Go to github.com and sign up: email, password, a username, then confirm the email. Free, no card.
2. Top right, **+** → **New repository**. Name it `karma`, choose **Public**, **Create repository**.
3. On the empty repo page click **uploading an existing file**. Unzip the folder I sent, then drag in `index.html`, `items.json`, `README.md` and the whole `assets` folder. Click **Commit changes**. (There is also an optional hidden file, `.nojekyll`; it makes Pages skip its Jekyll step. Dragging it in is fine, and skipping it changes nothing for this site.)
4. In the repo: **Settings** → **Pages**. Under **Build and deployment**, **Source**: **Deploy from a branch**. **Branch**: `main`, folder `/ (root)`. **Save**.
5. Wait up to 10 minutes. The site is at `https://YOUR-USERNAME.github.io/karma/`. Open it in a browser to check it loads.
6. Paste that URL into BotFather.

Updating later: open the file in the repo, click the pencil, edit, **Commit changes**. New covers and videos go through **Add file** → **Upload files**.

## Limits

- Uploading through the browser, a single file can be at most 25 MiB, and GitHub blocks anything over 100 MiB. A clip bigger than 25 MiB should be a `link` to Drive or YouTube instead of a file here.
- A Pages site can be up to 1 GB, with a soft bandwidth limit of 100 GB a month.

## Preview locally

```
python3 -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` straight from disk will not load `items.json`.

## Telegram

- Menu button: @BotFather → `/mybots` → your bot → **Bot Settings** → **Menu Button** → paste the Pages URL, button text `Karma`.
- Main Mini App: @BotFather → `/mybots` → your bot → **Bot Settings** → **Configure Mini App** → **Enable Mini App**, paste the same URL, title `Karma`, short name `karma`. The app then opens at `https://t.me/YOUR-BOT/karma`.

## Notes

- Dark only, on purpose. In a dark Telegram theme the page takes its background and text colours from the app; in a light theme it stays dark.
- No backend, so everything in `items.json` and `assets/` is public. Only put files there you want anyone to download.
