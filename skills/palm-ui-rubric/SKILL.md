---
name: palm-ui-rubric
description: Use when building or restyling any user-facing page, component, dashboard, or HTML artifact in palm's projects - especially Thai-language UI - whether a new page, a redesign, or "make it look good"; and before declaring any UI work done.
---

# Palm UI Rubric

## Overview

Agent-built UI on this machine keeps getting rejected on sight while its tests pass: a chat overlay reverted wholesale as "ไม่สวยเลย", a card-system rebuild rejected because data readability degraded, table text shipped at 13.5px and bumped to 14px "for Thai text readability", muted labels shipped at 2.5-3.5:1 contrast, pages that overflow or die on real phones. The pattern: decoration and Latin-calibrated defaults win over Thai readability, and verification happens at desktop width or not at all.

This rubric is what survives palm's review. Every floor below comes from a real rejection.

## The Rubric

1. **The two meta tags come first.** `<meta charset="utf-8">` and `<meta name="viewport" content="width=device-width, initial-scale=1">` in every page. Without charset, served Thai text renders as mojibake the moment the server omits a charset header. Without viewport, phones render the page at ~980px and scale down - every media query you wrote is dead, and the on-site phone user gets tiny unreadable text no matter how good the responsive CSS is.
2. **Thai text floor: 14px.** No element whose text contains Thai glyphs renders below 14px computed - including stat labels, units (ชม., %), footnotes, timestamps, badges, and table cells. The temptation is 11-13px for "meta" text because Latin tolerates it; Thai loops and vowel marks do not. When hierarchy needs a smaller step, de-emphasize with color-within-contrast and weight, not size below the floor.
3. **Contrast floor applies to muted text too.** Secondary/muted text still meets 4.5:1 against its actual background (3:1 only at >=24px, or >=19px bold). Do not mint a muted token below the floor - the original rejected pages died on gray labels between 2.5:1 and 3.5:1, and later baseline builds repeated the mistake at up to 4.4:1. Pick the muted color by computing the ratio, not by eye.
4. **One accent, semantic trio, neutrals for the rest.** One accent hue family for identity, plus amber/green/blue-or-red only where they carry status meaning. No per-tile decorative hues, no second accent for variety - the seven-hue dashboard reads as noise, and mismatched background tints were rejected verbatim ("พื้นหลังมันสีไม่ค่อยเข้ากันเลย").
5. **Readability outranks decoration.** Single-column bias on small screens; full-width rows over card grids when the content is records; every data field the spec provides stays visible at phone width - never hidden behind a breakpoint class to make a layout fit. When something must shrink to fit, shrink the decoration (heroes, avatars, chart height), never the data.
6. **Render and measure at 380px before declaring done.** Open the page at 380px width and check: no horizontal scroll (document scrollWidth <= viewport), smallest Thai-bearing font >= 14px, text ratios meeting rule 3's floors (4.5:1, or 3:1 for large text), every provided data string findable on the rendered page - and confirm in the SOURCE that rule 1's two meta tags are present, because a 380px desktop window applies your media queries even without the viewport tag while a real phone does not, so the render alone cannot catch that omission. All five are checkable from devtools or a script; "looks fine on my desktop preview" is the exact state every rejected page shipped in.

## When NOT to Use

- Non-UI work, terminal output, or code with no rendered surface.
- Tiny text edits to an existing page that do not touch layout, sizes, or colors - fixing a typo does not require re-measuring the page.

## Worked Example (real round, 2026-07-07)

Task: a Thai complaints dashboard, "used from phones on site". Three baseline builds produced polished-looking pages that all failed the same way: two omitted both meta tags (so their carefully written phone layouts would never even activate on a real phone), and all three set stat labels, units, and table text at 11.8-13.5px Thai with muted grays measuring 2.6-4.4:1. One scattered seven hue families across tiles.

The rubric-compliant version of the same page: both meta tags; base text 15px with nothing Thai below 14px; one teal accent plus the amber/blue/green status trio; muted label color chosen by computing 4.6:1 against the card background; stat tiles that collapse 4-across to 2x2, records as full-width stacked rows at phone width with the long complaint wrapping; then a 380px render pass confirming scrollWidth 380, min Thai font 14, zero contrast failures, all eleven data strings visible - plus a source check confirming both meta tags, since the render alone cannot prove that.

## Quick Reference

| Moment | Rule |
|---|---|
| Starting any HTML page | charset + viewport meta before anything else |
| Sizing any Thai text | Computed size >= 14px, no exceptions for labels/units/footnotes |
| Picking a muted/secondary color | Compute the ratio against the real background; >= 4.5:1 (3:1 only for rule 3's large text) |
| Choosing colors | One accent family + semantic status colors; neutrals elsewhere |
| Layout under pressure at phone width | Shrink decoration; records stack full-width (tiles may grid); never hide data fields |
| Declaring UI done | Render at 380px: scrollWidth, Thai font floor, contrast, all data visible - plus a source check that rule 1's meta tags are present |

## Rationalization Table

| Excuse | Reality |
|---|---|
| "Labels and units are meta text, small is fine" | That is Latin calibration. The accepted fix in every real incident was raising Thai text to 14px - labels and units included. |
| "The muted gray looks elegant" | The rejected pages looked elegant too, at 2.5-3.5:1. Compute the ratio; elegance that fails the floor ships a rejection. |
| "Each tile gets its own color for scannability" | Seven hues is not scannable, it is noise. Status colors carry meaning; the accent carries identity; nothing else gets a hue. |
| "The responsive CSS handles phones" | Without the viewport meta tag, none of that CSS runs on a phone. The two most polished baseline builds both shipped this way. |
| "It renders fine in my preview" | Desktop preview at full width is how every rejected page passed its own author's check. The floor checks run at 380px. |

## Red Flags - Stop and Run Rule 6

- An HTML file whose first lines lack either meta tag.
- Any Thai-bearing text computing below 14px on the rendered page.
- A color chosen for "muted" or "subtle" without a computed contrast ratio next to it.
- A breakpoint class whose effect is that a data field disappears on small screens.
- Declaring UI work that touched layout, sizes, or colors done without having rendered it at phone width.
