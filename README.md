# g-lifshitz.github.io

My portfolio: an old TV in front of a rug. Scroll in, turn the dial, or press ← → and 1–4.

Plain HTML, CSS and JavaScript, with no build step. To add a project, add an `<li>` to the guide in `index.html`. The TV reads its channels from there.

Browsers keep files for 10 minutes. After changing the CSS, the script or a picture, raise its `?v=` number in `index.html` so nobody gets a mix of old and new.

The rug is woven knot by knot in `tools/rug.py`. After changing it, run `python3 tools/make_rug.py` (needs Pillow).

Fonts: [VT323](https://fonts.google.com/specimen/VT323) and [Golos Text](https://fonts.google.com/specimen/Golos+Text), both under the [SIL Open Font License](https://openfontlicense.org).
