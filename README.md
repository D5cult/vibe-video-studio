<div align="center">

[![Vibe Video Studio — edit motion graphics and render video in your browser](media/cover.jpg)](https://d5cult.github.io/vibe-video-studio/)

An open-source motion graphics editor with browser-side video rendering.

**[Open the studio](https://d5cult.github.io/vibe-video-studio/)** · **[Watch the sample](https://d5cult.github.io/vibe-video-studio/sample.mp4)** · **[中文](#中文说明)** · **[Contribute](CONTRIBUTING.md)**

[![CI](https://github.com/D5cult/vibe-video-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/D5cult/vibe-video-studio/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-6c54c5)](LICENSE)

</div>

Start with a working project, arrange the clips, and control when the next graphic or line of text appears. The editor and encoder run in your browser.

![The editor with a motion graphics preview, clip list, and timing inspector](media/editor.jpg)

## What you can make

- **Flexible scenes.** Add, duplicate, reorder, and remove clips. Choose a visual and edit its text, length, and reveal time.
- **Same-frame comparison.** Save a checkpoint and switch between versions without moving the playhead.
- **Draft and full renders.** Get a ten-second draft for feedback or a complete 9:16 video. Browser-dependent output formats include MP4 and WebM, at 720 × 1280 and 24 fps.
- **Reusable outputs.** Save the editable JSON timeline or export SRT captions for an external editor. A separate [JSON prompt guide](docs/project-format.md) makes a project easy to draft with a coding assistant.

Try moving the reveal in clip **03** from **3 s** to **5 s**, then scrub to **14 s** and switch versions. The opening project explains frame rate. A second [motion graphics example](examples/ice-cup.json) is available to import.

## Run locally

Use Node.js 22+ and a recent desktop Edge or Chrome.

```bash
git clone https://github.com/D5cult/vibe-video-studio.git
cd vibe-video-studio
npm ci
npm start
```

Open [127.0.0.1:4178](http://127.0.0.1:4178/). Run `npm test` for timing, subtitle, and schema checks. Run `npm run build` to create the static site in `dist/`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the browser test.

Projects are stored locally in the browser. Exporting a project or video writes a local download. The editor currently uses Simplified Chinese and exports picture and embedded captions.

## 中文说明

Vibe Video Studio 是一个开源的 MG 短片编辑与渲染工具。镜头可以增删、复制和排序，画面、时长、字幕和揭晓时间可以分开调整。在同一帧切换修改前后，满意后导出 10 秒试片、完整视频、工程 JSON 或 SRT 字幕。

[在线体验](https://d5cult.github.io/vibe-video-studio/) · [工程格式与 AI 辅助提示词](docs/project-format.md) · [更新记录](CHANGELOG.md)

## License and credits

The studio is [MIT licensed](LICENSE). The workflow was inspired by [vibe-knowledge-interactive](https://github.com/wchhywizd/vibe-knowledge-interactive). The editor, graphics, and sample videos are original. See [third-party notices](THIRD-PARTY-NOTICES.md) for the media library and linked sources.
