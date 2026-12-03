# AI Wrapped

**Your year with AI, wrapped.** Drop your ChatGPT, Claude or Gemini export and get a Spotify-Wrapped-style story of everything you asked this year — top topics, late-night chats, your busiest day, your *prompt age*, your chat spirit animal and your AI personality.

**Live:** https://ai-wrapped-eight.vercel.app

## Features

- 📱 Full-screen story: tap to skip, hold to pause, animated progress bars
- 🎨 Morphing gradient backdrops, word-by-word reveals, count-up numbers and animated charts
- 🎵 Original generative soundtrack (Web Audio) that builds through the story, with a beat drop on the big reveal
- 📤 Share any slide, or the summary card, as an image (native share sheet on mobile)
- 🔒 100% client-side: exports are parsed in a Web Worker in your browser and never uploaded

## Getting your export

| AI | How |
|---|---|
| ChatGPT | Settings → Data controls → Export data → download the `.zip` from the email |
| Claude | Settings → Privacy → Export data → open the **conversations** link → `conversations-000.zip` |
| Gemini | takeout.google.com → Deselect all → My Activity (only *Gemini Apps*, format **JSON**) |

Drop one or more zips at once to combine AIs.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

Stack: Vite · React · TypeScript · Tailwind CSS v4 · Motion · JSZip · html-to-image

| Path | What |
|---|---|
| `src/lib/parsers/` | Export detection + ChatGPT / Claude / Gemini parsers |
| `src/lib/stats.ts` | Stats, topics, archetype, prompt age, spirit animal |
| `src/lib/music.ts` | Generative soundtrack |
| `src/components/slides.tsx` | Every slide and its palette |
| `src/components/Story.tsx` | Story player (navigation, share, audio) |

---

Made with ♥ by khushalt10 · Not affiliated with OpenAI, Anthropic or Google.
