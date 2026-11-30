# Technical specification

- The Node server and static build share an allowlist. Browser modules use relative paths for repository hosting.
- Each project has a version, title, optional note, and 1–12 scenes. Each scene contains caption text, timing, a visual preset, and optional source metadata. Valid existing version 1 projects can be imported.
- Canvas renders preview and export. Mediabunny uses available WebCodecs encoders for MP4 and WebM at 720 × 1280 and 24 fps.
- Browser storage holds a local draft and an optional comparison checkpoint. JSON and SRT downloads use UTF-8.
- CI checks schema, scene boundaries, edits, and video playback from a repository subpath.
