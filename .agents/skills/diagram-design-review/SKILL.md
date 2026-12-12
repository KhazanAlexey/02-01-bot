---
name: updating-c4-diagrams
description: Use when project or product documentation changes the intended C4 architecture diagrams, especially when existing PlantUML sources and rendered files may become obsolete.
---

# Updating C4 Diagrams

## Overview

Create a reviewed replacement set from authoritative documentation. Published diagrams remain untouched until design approval; afterward the canonical directory contains only the approved set.

## Required Workflow

1. Read the relevant product specs, architecture instructions, and current diagram inventory. Decide whether the requested diagrams describe AS IS or TO BE. If documentation conflicts on a material choice such as webhook versus polling, ask one focused question instead of guessing.
2. Define the target set: C4 levels, filenames, systems, relationships, technology labels, and paired rendered artifacts. Do not treat current implementation as authoritative when the user explicitly asks for diagrams based on target documentation.
3. Build candidate `.puml` files outside the published diagram directory. Render matching SVG candidates, run PlantUML validation, and visually inspect every rendered diagram for clipping, unreadable labels, misleading arrows, and excessive density.
4. Present the candidate renders for design review and wait. Do not overwrite or delete the published set before approval. Apply feedback only to candidates, then validate, render, and show them again.
5. After explicit approval, replace the published set. Remove every obsolete source and rendered artifact in scope; Git is the history, so do not retain `old`, `backup`, or parallel legacy copies. Ensure each approved `.puml` has its matching rendered file and only the new set remains.
6. Verify the final inventory, PlantUML syntax, rendered output, stale terminology, and version-control diff. Report what changed and any mismatch between the target diagrams and current code.

If review is cancelled, discard candidates and leave the published set unchanged.

## Learning From Corrections

When the user gives a correction that should affect later runs, update this local `SKILL.md` during the same task before finishing. A correction is reusable when the user marks it as future-facing (`всегда`, `в следующий раз`, `не повторяй`) or when it changes an invariant of this workflow. Record the narrow rule under **Learned Corrections**, apply it to the current candidates, and re-run affected checks.

Write reusable C4 workflow knowledge here, not in global skills or `AGENTS.md`. Do not edit skills outside this repository. If feedback is specific only to one diagram's content, fix the diagram without turning it into a general rule.

## Quick Reference

| Phase | Canonical diagrams | Candidates |
|---|---|---|
| Before review | Untouched | Built, rendered, validated |
| During review | Untouched | Revised and re-rendered |
| After approval | Replaced by approved set; obsolete files removed | Removed |
| Review cancelled | Untouched | Removed |

## Example Artifact Lifecycle

If `docs/c4` contains an echo-bot set while the new specs describe currency and weather commands, build the replacement `.puml` and SVG files in a temporary candidate directory. Review those renders while `docs/c4` stays unchanged. After approval, publish the reviewed set and remove every echo-only or superseded artifact from `docs/c4`.

## Common Mistakes

| Temptation | Required response |
|---|---|
| “Updating in place is faster.” | Keep published diagrams intact until design approval. |
| “Keep old and new sets for safety.” | After approval keep only the approved set; use Git for history. |
| “PlantUML rendered, so review is done.” | Inspect every render visually and obtain user approval. |
| “Put the user's correction in `AGENTS.md`.” | Put reusable workflow corrections in this local skill. |
| “The docs mostly imply one transport.” | Ask when conflicting evidence changes architecture. |

## Learned Corrections

- A transport conflict must be resolved explicitly; in this project, webhook was selected over long polling for the current documentation-driven update.
- Design review happens on isolated candidates. Only after approval may they replace the published diagrams, and no obsolete diagram artifacts remain afterward.
- Reusable user corrections update this repository-local skill, never a global skill.
- Keep this skill under the repository's `.agents/skills`; do not install, copy, or synchronize it into global skill directories.
