# AI Wrapped

**Your year with AI, wrapped.** Drop your ChatGPT, Claude or Gemini export and get a Spotify-Wrapped-style story of everything you asked this year — top topics, late-night chats, your busiest day, your *prompt age*, your chat spirit animal and your AI personality.

**Live:** https://myaiwrapped.vercel.app

**Read the story behind it:** [AI Wrapped: Your Year With ChatGPT, Claude and Gemini](https://khushalthepane2000.medium.com/ai-wrapped-your-year-with-chatgpt-claude-and-gemini-7cdd256cc70e) on Medium

## Features

- 📱 Full-screen story: tap to skip, hold to pause, animated progress bars
- 🎨 Morphing gradient backdrops, word-by-word reveals, count-up numbers and animated charts
- 🎵 Original generative soundtrack (Web Audio) that builds through the story, with a beat drop on the big reveal
- 📤 Share any slide, or the summary card, as an image (native share sheet on mobile)
- 💞 **AI Compatibility**: send a friend a link and compare your AI habits (the link carries only summary stats, in the URL hash, never chats)
- 🙈 **Most embarrassing questions**: your "how do I center a div" moments, tap any to hide it before sharing
- 🤖 **When your AI went rogue**: nicknames it gave you, random language switches, and every time you had to say "stop"
- 🖼️ **Post card**: a 1080×1080 image sized for LinkedIn and Medium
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
