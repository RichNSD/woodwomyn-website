# Wood Womyn Website
The repo for [woodwomyn.com](https://woodwomyn.com), hosted on GitHub Pages. It's plain HTML, CSS, and JavaScript with no build step: whatever is on `main` is what's live.

## File structure

```
.
├── index.html            # Home: header photo, story, gallery
├── 404.html              # Not-found page
├── css/main.css          # All styles
├── js/
│   ├── main.js           # Footer year
│   └── gallery.js        # Gallery grid and full-screen viewer
├── photos/
│   ├── gallery.json      # The list of photos the gallery shows
│   ├── thumb/            # 900px copies for the grid
│   └── web/              # 2000px copies for the viewer
├── scripts/
│   └── build-photos.py   # Makes the two sizes and updates gallery.json
└── assets/               # Header photo, fonts, browser tab icon
```

## Previewing locally
Run `python -m http.server` in this folder and open http://localhost:8000. Opening `index.html` directly won't work, because the page loads `gallery.json`.

## Adding photos

```bash
pip install pillow
python scripts/build-photos.py path/to/exports
```

Then open `photos/gallery.json` to set the order and fill in each new photo's `alt` (a description for screen readers) and, if you like, `title` (shown under the photo in the viewer).

The page only reads `gallery.json`, so a future upload tool just has to put the images somewhere and add an entry to it. `thumb` and `web` can be paths in this repo or full URLs on another host (which would need to be a host browsers can load images from). `w` and `h` are the photo's width and height.

## Adding a shop link
There's a marked spot for it in the navigation in `index.html`.

## Header photo
The `header-*` files in `assets/images/` are one photo at several sizes. `.hero-photo` in `css/main.css` controls how much of the screen it takes up.

## Fonts
[Vollkorn](https://fonts.google.com/specimen/Vollkorn) for the text and [Fleur De Leah](https://fonts.google.com/specimen/Fleur+De+Leah) for Rita's signature, both used under the SIL Open Font License.
