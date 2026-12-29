# Product case studies

`Source/Content/CaseStudies.ts` defines a single typed case model with seven block kinds, shared by `Source/Components/CaseBlocks.tsx`. Current featured chapters in `Source/Content/Portfolio.ts` use the same renderer; their approved text, visual variants and index stay unchanged. Temporary case illustrations have been removed at the owner’s request; only supplied media should be added next.

The approved site design is frozen. Apricot, Bezdna and Unorthodox are in the current index; English and GeorgianWriter remain registered, unpublished identities. The next pass fills approved case content without redesigning the site or inventing outcomes.

## Adding supplied content

- Apricot, Bezdna, English and GeorgianWriter retain registered editorial identities. Unorthodox also retains its registered identity and has an approved custom chapter. They are editorial identities, not public placeholder pages. A case becomes visible only after it is explicitly added to the existing featured `Projects` list with its approved introduction, number and editorial variant. No new route is created automatically.
- Optional sections are ordered Problem, Context, Solution, Process, Implementation, Verified result. Omit a section when its content is unknown; undefined and empty sections render nothing. Add only factual content supplied or confirmed by the owner.
- Blocks use the discriminated `kind` field: text (optional label), image (external asset, optional dimensions/caption/note), video (native controls, poster, optional dimensions, WebVTT captions track), gallery (ordered image blocks), beforeAfter (two identified images), metrics (label/value and optional evidence source), caption. Use descriptive image alt text, accurate video labels, and evidence for claims. Avoid fake values or filler media. Before/After is a native, labeled comparison; do not assume an interactive slider.
- Asset paths should resolve to approved bundled local URLs or explicitly reviewed media; use imported asset URLs for Vite-managed files. Images are lazy-loaded; videos do not autoplay. The generic video block preloads metadata; the Unorthodox player defers metadata until it approaches the viewport. Provide dimensions when known to reserve aspect ratio.
- Existing approved classes/native elements define presentation. Future blocks intentionally have no speculative new styling; propose design refinements after actual case content arrives. Run the existing check and verify real mobile/desktop with supplied media.

## Unorthodox (approved 2026-12-28)

The production chapter is rendered and hydrated in the ordinary portfolio tree. Content lives in `Source/Content/Unorthodox.ts`; its custom editorial layout and player live in `Source/Components/Unorthodox`, and all supplied artwork and media are in `Source/Assets/Unorthodox`. The final paper palette, black game mark replacing the first lowercase o in Unorthodox (0.72 em), responsive layout and player are fixed; discarded Debug modes and runtime palette arithmetic are removed. Native video playback starts only on user action. The video is not fetched during cold page entry.
