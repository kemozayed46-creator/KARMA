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

Commit the change and the site updates in about a minute. A section with no items is hidden.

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
