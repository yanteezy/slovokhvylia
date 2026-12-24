# Slovokhvylia (Словохвиля)

A single-page website for a speech therapist, written in plain HTML, CSS and JavaScript. The interface is in Ukrainian.

This is a demo version. The therapist, the location and the experience shown on the page are fictional, and several sections still contain placeholders.

<!-- Add a screenshot here -->

## Features

- **Guide line.** An SVG line styled as a sound wave is drawn as the visitor scrolls. It leads from section to section, and blocks appear when its tip reaches them.
- **Animated headings.** The line writes the first letter of most section headings.
- **Interactive larynx illustration.** The line splits in two and outlines the larynx. Each part can be opened with a mouse or a keyboard and shows a card about the therapist.
- **Requests by age.** Tabs with keyboard navigation (arrow keys, Home, End).
- **Booking form.** Available in the contacts section and in a modal dialog, with inline validation and a hidden anti-spam field.
- **FAQ accordion, mobile menu and dialogs** built on the native `<dialog>` element.
- **Responsive layout**, with a separate line route for narrow screens.
- **Reduced motion.** Animations are turned off when the system asks for it.

## Tech stack

- HTML, CSS and vanilla JavaScript
- No frameworks, dependencies or build step
- Google Fonts: Cormorant Garamond and Manrope (loaded from Google's servers)

## Project structure

```
index.html   Page markup and text
styles.css   Styles, responsive rules and CSS animations
script.js    Form, dialogs, tabs, larynx cards and the guide line
```

## Getting started

There is nothing to install. Download or clone the project and open `index.html` in a browser.

You can also serve the folder with any static server. With Python 3:

```
python -m http.server 8080
```

Then open <http://localhost:8080>.

## Configuration

The project uses no environment variables. The only setting is a constant at the top of `script.js`:

| Constant | Default | Purpose |
|---|---|---|
| `FORM_ENDPOINT` | `''` | URL that receives the form as a `POST` request |

While it is empty, the form runs in demo mode: it checks the fields and shows a message, but sends nothing. The value is visible to anyone who opens the page, so do not put a secret there.

## Tests

There are no automated tests.

## Known limitations

- Photos, certificates, reviews, prices, contacts and some biography details are placeholders. Search for `TODO` to find them.
- The privacy policy contains blanks to fill in.
- The page has a `noindex` tag, so search engines are asked not to index it.
- Animated first letters are defined only for the letters used in the current headings (`PENS` in `script.js`). A heading that starts with another letter simply appears without the drawing effect.
