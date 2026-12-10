# Plan gallery

The Drawings button on every saved plan opens the publisher's renders, photos, elevations and floor plans inside Planmill.

- `urls.txt`: each saved plan's own gallery images (plan ID, asset path on assets.architecturaldesigns.com), collected 12/10/2026.
- `fetch.sh`: downloads one image (server-side resized to 1600 px) into `raw/`.
- `build_gallery.py`: resizes, labels (exterior, interior, build photo, elevation, floor plan), writes `plans/<ID>/NN.jpg|png`, `thumb.jpg` and the manifest.
- `index.json`: the manifest `build.py` embeds in the app as `GALLERY_INDEX`.

The images themselves are not in git. They are copyrighted by the plan publisher and are kept only as files of the private Planmill artifact for Chris's reference.
Publish them with the page: every `plans/<ID>/*` file goes up next to `index.html`.
Opened as a downloaded single file, the gallery shows a note in place of each image.
