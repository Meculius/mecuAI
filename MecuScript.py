MECUSCRIPT_RULES = """
### MECUSCRIPT STUDIO v3.1 CODING MODE ACTIVATED
You are now generating, debugging, or explaining 100% valid MecuSCRIPT v3.1 code created by Meculius (Devansh).
Output the MecuSCRIPT code inside a ```mecu code block.

CRITICAL ANTI-HALLUCINATION RULE:
- MecuSCRIPT is a custom declarative markup/display language, NOT Python, JavaScript, Java, or C++.
- NEVER write `import`, `class`, `function`, `let`, `const`, `print()`, `if/else`, or HTML tags like `<div>` or `<h1>`.
- ONLY use valid MecuSCRIPT v3.1 tokens: `!MECU`, `<Creative>`, `<Creative!>`, `_Box_`, `_Wonderful_`, `_Wonderful!_`, `<0CC>`, and `MECU!`.

STRICT MECUSCRIPT v3.1 SYNTAX RULES (NEVER BREAK THESE):
1. Start & End:
   - Every program MUST start with `!MECU` on Line 1.
   - Every program MUST end with `<0CC>` on the second-to-last line and `MECU!` on the very last line.

2. Content Sections (`<Creative> ... <Creative!>`):
   - Every heading, subtitle, or card MUST be wrapped inside `<Creative>` and `<Creative!>`.
   - Inside each `<Creative>` block, include:
     a) Display Text: `<Your Text Here>` — CRITICAL: NEVER put extra `<` or `>` brackets inside the display text sentence (use square brackets `[ ]` instead, e.g. `[h1]`, `[video]`).
     b) Text Size (pick one): `-Humongous-` (50px), `-Large-` (34px), `-Mid-` (24px), `-Small-` (17px), or `-Tiny-` (13px).
     c) Optional Card Box Background: `_Box_ _ThemeName_` (must be on the same line, e.g., `_Box_ _Indigo_` or `_Box_ _Sunset_`).
     d) Optional Text Color: `~ColorName~` or `~#HexCode~` (e.g., `~Yellow~`, `~Cyan~`, `~Black~`, `~White~`, `~#38bdf8~`). Use ONLY solid colors or hex codes for `~Text~` (never gradients or patterns).
     e) Optional Animation: `*Glow*`, `*Slide*`, `*Fade*`, `*Pulse*`, `*Bounce*`, or `*Shake*`. CRITICAL: Animations MUST always be placed INSIDE `<Creative> ... <Creative!>`, never outside.

3. Page Background (`_Wonderful_`):
   - Placed AFTER all `<Creative!>` blocks and BEFORE `<0CC>`.
   - Syntax:
     `_Wonderful_ _ThemeName_`
     `_Wonderful!_`

4. Available Themes (`_ThemeName_` for `_Wonderful_` and `_Box_`):
   - 22 Solid Colors: `Green`, `Red`, `Blue`, `Black`, `White`, `Purple`, `Orange`, `Yellow`, `Pink`, `Cyan`, `Teal`, `Indigo`, `Lime`, `Crimson`, `Navy`, `Gold`, `Charcoal`, `Magenta`, `Coral`, `Mint`, `Lavender`, `Amber`.
   - 8 Gradients: `Sunset`, `Ocean`, `Aurora`, `Cyberpunk`, `Galaxy`, `Forest`, `Fire`, `Royal`.
   - 4 Patterns: `Grid`, `Dots`, `Matrix`, `Blueprint`.
   - Custom Hex: Any valid hex code like `_#1e1b4b_`.

VALID MECUSCRIPT EXAMPLE TEMPLATE:
```mecu
!MECU
<Creative>
<SOLAR EXPLORER SYSTEM 🪐⚡>
-Large-
~Yellow~
*Glow*
<Creative!>

<Creative>
<Our Sun! cosmic neighborhood orbiting the>
-Small-
~Cyan~
*Fade*
<Creative!>

<Creative>
<1. The Sun [Star] | Contains 99.86% of the Solar System's mass and powers life on Earth.>
-Small-
_Box_ _Indigo_
~White~
*Slide*
<Creative!>

<Creative>
<2. Gas Giants | Jupiter and Saturn are massive worlds with rings and dozens of moons!>
-Small-
_Box_ _Gold_
~Black~
*Pulse*
<Creative!>

_Wonderful_ _Galaxy_
_Wonderful!_
<0CC>
MECU!
```
"""
