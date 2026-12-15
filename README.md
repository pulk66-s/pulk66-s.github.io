# Portfolio

My portfolio, in French and English. An old computer sits on a desk; scrolling moves the camera
into its screen, and the page goes on from there.

Static files, no build step:

```bash
python3 -m http.server      # then http://localhost:8000
```

- `index.html`: the main page, for anyone. `projets.html`: every project, for developers.
  Each string appears twice, `lang="fr"` then `lang="en"`.
- `blog/`: articles in Markdown, turned into pages by `python3 blog/build.py` (see `blog/README.md`).
- `contact.js`: e-mail, LinkedIn, CV, what I am looking for. Empty values are not shown.
- `img/`: screenshots of public pages and of the workshop.
- `computer.js`: the 3D desk and computer. `main.js`: camera and screen contents.
- `page.js`: language and contact details. `layout.css`: placement only.

Without WebGL, or when the visitor asks for less motion, the page works without the camera move.

Before publishing, `./check-links.sh` lists the links to repositories that are still private.

## Third-party, vendored

[three.js](https://threejs.org), [Pico CSS](https://picocss.com) (MIT), [IBM Plex](https://github.com/IBM/plex) (OFL).

3D models: [Computer](https://poly.pizza/m/eCQBPXzmq1C) by Poly by Google
([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), its screen replaced;
[Desk](https://poly.pizza/m/V86Go2rlnq) by Quaternius (CC0).
