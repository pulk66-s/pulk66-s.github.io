# Portfolio

My portfolio, in French and English, in two versions:

- `index.html`: one plain page, for anyone (recruiters, HR).
- `bureau.html`: a Windows 98 desktop for developers, with every project. JackOS, the operating
  systems I wrote, boots for real in one of the windows.

Static files, no build step:

```bash
python3 -m http.server      # then http://localhost:8000
```

- `contact.js`: e-mail, LinkedIn, CV, what I am looking for. Empty values are not shown.
- Text lives in the two HTML files. Each string appears twice, `lang="fr"` then `lang="en"`.
- `app.js`: the desktop's windows, taskbar, language and emulator.
- `layout.css`: the desktop's placement only. The look comes from 98.css there, Bulma on the plain page.

Third-party, vendored: [Bulma](https://bulma.io),
[Bootstrap Icons](https://icons.getbootstrap.com), [98.css](https://jdan.github.io/98.css/) and
[pixelarticons](https://pixelarticons.com) (MIT), [v86](https://github.com/copy/v86) (BSD-2-Clause),
SeaBIOS (LGPLv3).

Before publishing, `./check-links.sh` lists the links to repositories that are still private.
