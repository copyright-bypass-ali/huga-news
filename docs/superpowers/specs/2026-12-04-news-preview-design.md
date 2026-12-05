# HUGA NEWS automated video: 1-minute preview (v1)

**Why:** fb runs HUGA NEWS (US politics, economy, world news) and already has an agent pipeline
(research -> conversational TTS script -> Vox-style papercut visuals). The goal is premium,
top-channel editing quality (reference: Paper Billions), built step by step from a 1-minute preview
that becomes the template for every video.

**Approach (approved in thread):** Remotion compositions driven by a per-story JSON script.
Alternatives considered: HyperFrames (HeyGen HTML-to-video, younger ecosystem) and editing
templates in a desktop editor (not automatable). Remotion chosen for code-driven control and React ecosystem.

**v1 scope:** 16:9 1080p, ~60 s. Papercut parallax scenes, kinetic numbers synced to narration words,
evidence clipping with highlighter, charts/counters, ticker, captions, source chip, wipes, SFX + bed.
Voice: openai.fm (manual, by fb) or Kokoro (automated fallback).

**Next steps (fb to review):** maps, real photo cut-outs with licence credits, better music/SFX,
beat-synced cuts, Shorts 9:16 + thumbnail output, automated story research.

**Anti-goals:** fabricated quotes, synthetic faces/voices of real people, unsourced claims.
