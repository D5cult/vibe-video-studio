# Project JSON

Vibe Video Studio reads a versioned project as editable data. A coding assistant can generate the JSON below. Import the file before rendering and review the timeline in the editor.

| Key | Format |
| --- | --- |
| `version` | `1` |
| `title` | Text, up to 52 characters |
| `note` | Optional text, up to 350 characters |
| `scenes` | Ordered array of 1–12 scenes |

Each scene needs `title`, `duration`, `cue`, and `visual`. Titles support 36 characters and optional `caption` text supports 110. Durations are 2–12 seconds. Cues start at zero and end at least half a second before the scene ends. Both use half-second increments. An optional `source` can be an HTTPS link.

- Use `plain` for a text card.
- Use `compare` for two cards and provide both `cardA` and `cardB`, up to 20 characters each. The second card appears at the cue.
- Use `frames` to show positions across animation frames.
- The built-in illustration presets are `question`, `cards`, `reveal`, and `takeaway`.

## Prompt for a coding assistant

> Draft a Vibe Video Studio project JSON for a 25-second portrait video about my topic. Give each clip one visual idea and a short caption. Set an explicit cue for each reveal. Place the URL of any verified claim in its scene's source field. Follow this format and return valid JSON only.

## Minimal example

```json
{
  "version": 1,
  "title": "One second of animation",
  "scenes": [
    {
      "title": "From frames to motion",
      "caption": "At 24 fps, 24 still images play in one second.",
      "duration": 5,
      "cue": 1.5,
      "visual": "frames"
    }
  ]
}
```
