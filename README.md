# Portfolio

My portfolio as a Windows 98 desktop, in French and English. JackOS, the operating systems I
wrote, boots for real in one of the windows.

Static files, no build step:

```bash
python3 -m http.server      # then http://localhost:8000
```

- `index.html`: all the text. Each string appears twice, `lang="fr"` then `lang="en"`.
- `app.js`: windows, taskbar, language, emulator. Contact details go in `CONTACT`, at the top.
- `layout.css`: placement only. The look comes entirely from 98.css.

Third-party, vendored: [98.css](https://jdan.github.io/98.css/) and
[pixelarticons](https://pixelarticons.com) (MIT), [v86](https://github.com/copy/v86) (BSD-2-Clause),
SeaBIOS (LGPLv3).

Before publishing, `./check-links.sh` lists the links to repositories that are still private.
