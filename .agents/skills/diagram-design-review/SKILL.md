---
name: diagram-design-review
description: Use when C4 architecture diagrams must change — project documentation or code changed the architecture, existing PlantUML sources and rendered files may become obsolete, or a diagram is being reviewed for readability.
---

# Diagram Design Review

## Overview

Change diagrams so that a reviewer can compare "before" and "after" side by side. Every published diagram that is edited gets a `.before.*` copy that lives until the reviewer says otherwise. Every finding from the review that applies beyond one diagram becomes a rule in this skill.

## Required Workflow

1. Read the relevant product specs, architecture instructions (`AGENTS.md`), and current diagram inventory. Decide whether the requested diagrams describe AS IS or TO BE. If documentation conflicts on a material choice such as webhook versus polling, ask one focused question instead of guessing.
2. Define the target set: C4 levels, filenames, systems, relationships, technology labels, and paired rendered artifacts. Do not treat current implementation as authoritative when the user explicitly asks for diagrams based on target documentation.
3. Before the first edit of a published diagram, save its published version next to it as `<name>.before.puml` and `<name>.before.svg`. Take them from the last commit (`rtk proxy git show HEAD:<path> > …` — raw output, not filtered by rtk) and check that the hashes match `HEAD`. If the diagram is new, there is nothing to copy.
4. Edit, run `plantuml -checkonly`, render SVG, and visually inspect every rendered diagram (render PNG to the scratchpad and look at it) for clipping, unreadable labels, misleading arrows, layers out of top-down order, and excessive density. Split an overloaded component diagram as described below.
5. Before handing over for review, run `rtk ls` in the diagram directory and confirm that both `.before.puml` and `.before.svg` exist for every changed published diagram. Show "before" and "after" and wait.
6. Apply review feedback, re-render, re-check. Delete `.before.*` copies only when the reviewer says so; Git is the long-term history, so after that do not keep `old`, `backup` or other parallel copies.
7. Verify the final inventory, PlantUML syntax, rendered output, stale terminology (renamed objects, removed files), and the version-control diff. Report what changed and any mismatch between the diagrams and current code.

## Splitting Overloaded Component Diagrams

When a component diagram becomes hard to read (tens of arrows, unclear who calls whom):

- Keep `03-component.puml` as an **overview**: all components with layer boundaries, the request path up to use cases, and adapter → external system arrows. Use case dependencies are left to the scenario diagrams; a comment in the overview lists them.
- Add `03-component-<scenario>.puml` per scenario. Scenarios with the same structure (for example, use case → external API + presenter + Telegram) share one file.
- Element aliases, names, technologies and descriptions are identical in every file, so a component is recognised at a glance across diagrams.

## Learning From Review

Anything caught during a review — a user correction or a defect you found yourself while inspecting renders — that would apply to later runs is recorded in this skill during the same task, before finishing. Record the narrow rule under **Learned Corrections**, apply it to the current diagrams, and re-run affected checks.

Write reusable diagram workflow knowledge here, not in global skills or `AGENTS.md`. Do not edit skills outside this repository. If a finding is specific only to one diagram's content, fix the diagram without turning it into a general rule.

## Quick Reference

| Phase | Published diagram | `.before.*` copies |
|---|---|---|
| Before first edit | Untouched | Created from `HEAD`, hashes checked |
| Editing / review | Edited in place, re-rendered | Kept; presence checked with `ls` before hand-over |
| After reviewer's word | Final version | Deleted |
| Review cancelled | Restored from `.before.*` / Git | Deleted |

## Common Mistakes

| Temptation | Required response |
|---|---|
| "Small fix, no need for a before-copy." | Any edit of a published diagram gets `.before.puml` and `.before.svg`. |
| "Review is done, clean up the copies." | Copies live until the reviewer says otherwise. |
| "PlantUML rendered, so review is done." | Inspect every render visually and obtain approval. |
| "One more arrow won't hurt." | Past readability limits, split into overview + scenario diagrams. |
| "Put the correction in `AGENTS.md`." | Put reusable diagram workflow corrections in this local skill. |
| "The docs mostly imply one transport." | Ask when conflicting evidence changes architecture. |

## Learned Corrections

- A transport conflict must be resolved explicitly; in this project, webhook was selected over long polling.
- Reusable corrections and review findings update this repository-local skill, never a global skill. Keep it under the repository's `.agents/skills`; do not install, copy, or synchronize it into global skill directories.
- Split an overloaded component diagram by scenario: overview plus `03-component-<scenario>.puml`, scenarios with the same structure in one file, element names identical everywhere. Reason: one diagram reached about 40 arrows and it became unclear who calls whom.
- "Before" copies live until the reviewer says otherwise: before hand-over check with `ls` that both `.before.*` files are present. This replaces the earlier rule of building candidates in a separate directory.
- Components of one folder with different roles (entry routing vs. presenters called by use cases) go into separate boundaries; otherwise PlantUML places the whole folder in one block and arrows run upward against the layer order.
- PlantUML 1.2026.10 embeds deprecation warnings from the upstream C4-PlantUML include (`NEW_C4_STYLE`, `ROUNDED_STYLE`, `NO_LAY_ROTATE`) into rendered images; `!pragma warning disable` does not suppress them. Treat this as an upstream renderer/library compatibility issue and do not distort diagram sources to hide the banner.
- `rtk git show` may filter output: create `.before.*` copies through `rtk proxy git show` and compare hashes with `HEAD`.
- When an overview contains several populated layer boundaries, add explicit `Lay_D`/`Lay_R` constraints between the boundaries. Otherwise Graphviz may place independent presenter and adapter groups side by side and make the diagram extremely wide even after scenario details have been split out.
