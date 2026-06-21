# BSocial — Brief → Creative Brief + Influencer Script

Project 03 (updated scope, June 2026). Replaces the old AI Agent Script Generator
— but keeps the part of the old tool that mattered: pasting in a brief and
getting a usable script out. Now it produces both a creative brief AND a
ready-to-shoot influencer script from the same client brief, in one pass.

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your real Anthropic API key into .env.local
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel (replacing the old project)

1. Push this folder to a GitHub repo (new repo, or overwrite the old
   `agent-script-generator` repo's contents).
2. In Vercel, either:
   - Point your existing `agent-script-generator` project at the new repo/branch, **or**
   - Create a new Vercel project and redirect/replace the old domain.
3. In Vercel → Project → Settings → Environment Variables, add:
   - `ANTHROPIC_API_KEY` — your Anthropic API key (Production + Preview)
4. Redeploy.

## How it works

- `app/page.tsx` — the interface: paste a brief OR upload a `.pdf` / `.docx` /
  `.txt` file on the left (it gets extracted into the same text box, editable
  before you generate). Get two tabs on the right — **Creative Brief** and
  **Influencer Script** — each with a Copy button and a "Download .docx" button.
- `app/api/convert/route.ts` — the conversion engine. One Claude call returns
  both outputs as structured JSON:
  - **Creative Brief**: the 7-section translation map from the BSocial brief
    (Creative Objective, The Human, Hero Line, Tone, Visual Direction, Format
    Notes, Red Lines), with the two refinements called out in the brief baked
    into the prompt (the "Human" section needs one real category-relevant
    habit, not generic; "Visual Direction" needs to be mood-board-searchable).
  - **Influencer Script**: a ready-to-shoot 30–60s Reel/TikTok script — hook
    line, beat-by-beat shot list (visual + line), caption, hashtags, and a
    single CTA. Structured the way the better-performing influencer content
    in your Molped reference deck was actually built: open on a relatable
    moment, let the insight land, soft brand integration, one clear CTA — not
    a hard product pitch.
- `app/api/extract/route.ts` — parses an uploaded brief file server-side
  (`pdf-parse` for PDFs, `mammoth` for `.docx`, plain read for `.txt`/`.md`)
  and returns the extracted text to populate the input box.
- `app/api/export/route.ts` — builds a formatted `.docx` (using the `docx`
  package) for either the creative brief or the script, and streams it back
  for download.

## Next steps per the brief

- Run 3 real client briefs through it, sit with a designer AND a creator, and
  refine the system prompt in `route.ts` based on what's missing or wrong in
  either output.
- Test on a live, current brief with an AM, the creative team, and (for the
  script half) whoever briefs influencers, before calling it done.
