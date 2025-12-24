# Quick Reference Guide - Y2K/iPod Explore Page

## 🎨 Core Visual Language

```
┌─────────────────────────────────────────────────────┐
│                GRADIENT BACKGROUND                   │
│         (Pink → Blue → Purple pastel)                │
│                                                      │
│  ┌──────────────────────────────────────────────┐  │
│  │ ⬜ Explore.exe 🔍                     ❌ │  │ ← Title Bar
│  ├──────────────────────────────────────────────┤  │
│  │ ┌──────────────────────────────────────────┐ │  │
│  │ │  👤  👤  👤  👤  👤  [Stories Bar]    │ │  │
│  │ └──────────────────────────────────────────┘ │  │
│  │ ──────────────────────────────────────────── │  │
│  │ ┌──────────────────────────────────────────┐ │  │
│  │ │ 🎵 SOTD.exe                             │ │  │
│  │ │ ┌────────────────────────────────────┐  │ │  │
│  │ │ │ @username  • Song of the Day       │  │ │  │
│  │ │ │ [🎨][Track Name    ]               │  │ │  │
│  │ │ │ [Art][Artist Name  ]               │  │ │  │
│  │ │ │ [80x][Caption text ]               │  │ │  │
│  │ │ │ [▶Play][💾Save][+List]            │  │ │  │
│  │ │ │ ❤️23 🔥45 😮12 😂8                │  │ │  │
│  │ │ └────────────────────────────────────┘  │ │  │
│  │ └──────────────────────────────────────────┘ │  │
│  │                                               │  │
│  │ [More Cards Below...]                         │  │
│  │ [Scroll Down ↓]                               │  │
│  └──────────────────────────────────────────────┘  │
│                                                      │
└─────────────────────────────────────────────────────┘
```

## 🎯 Key Design Elements Checklist

### Must-Haves:
- [ ] Bold black borders (2-3px) on EVERYTHING
- [ ] Gradient backgrounds (pastel pink/blue/purple)
- [ ] Window.exe title bars with icons
- [ ] Monospace fonts for titles
- [ ] Bright yellow (#FFD700) for primary actions
- [ ] Chunky drop shadows (2px 2px)
- [ ] Circular avatars for friends
- [ ] Album art prominently displayed
- [ ] Emoji reactions with counts
- [ ] Pill-shaped buttons

## 📏 Core Measurements

```
SPACING SCALE:        BORDER WIDTHS:         COLORS:
xs:  4px              thin:   1px            Yellow:  #FFD700
sm:  8px              medium: 2px ← default  Pink:    #FF69B4
md:  16px ← default   thick:  3px            Blue:    #00BFFF
lg:  24px                                    Purple:  #9370DB
xl:  32px             RADII:                 Black:   #000000
xxl: 48px             window: 8px            White:   #FFFFFF
                      pill:   999px          Grey:    #F5F5F5
```

## 🎭 Component Quick Specs

### Story Avatar (Friends Bar)
```
┌─────────────┐
│   ┌─────┐   │  Size: 64x64px
│   │     │   │  Border: 2-3px (yellow if active)
│   │ 👤  │   │  Glow: 8px yellow shadow
│   └─────┘   │  Indicator: 🎵 badge (24x24px)
│  Username   │  Text: 11px, grey
└─────────────┘  Width: 70px total
```

### Card Window
```
┌──────────────────────┐
│ 🎵 SOTD.exe      [×] │ ← 32px title bar, white bg
├──────────────────────┤
│                      │
│   [Content Here]     │ ← 16px padding
│                      │ ← Off-white bg (#F5F5F5)
│                      │
└──────────────────────┘
  ↑ 2px black border, 8px radius, shadow
```

### Button (Y2K Style)
```
┌──────────────┐
│   🔥 Text    │  Height: 36-56px
└──────────────┘  Border: 2px black
  ↘shadow         Radius: pill (999px)
                  BG: yellow/grey/white
```

### Reaction Bar
```
❤️ 23   🔥 45   😮 12   😂 8
↑━━━━━━━━━━━━━━━━━━━━━━━━━↑
Active reaction = yellow pill background
16-18px emojis, 14px counts, 40px tap targets
```

## 🎨 5 Card Types Overview

### 1️⃣ SOTD Card
- Single track
- Author + caption
- Full actions (play, save, playlist)
- Reactions

### 2️⃣ Season Card  
- Multiple tracks (3-5)
- Collection/playlist
- Title + author
- Reactions

### 3️⃣ Trending Card
- Numbered list (1,2,3...)
- Top trending tracks
- Inline reaction counts
- No author

### 4️⃣ Breaking Out Card
- 2-3 emerging artists
- Growth labels ("+245%")
- Track info + reactions
- 📈 emphasis

### 5️⃣ Game Highlight Card
- Two sections:
  - Most Missed ❌
  - Most Guessed ✅
- Stats + percentages
- Optional CTA button

## 🎯 Design Principles

1. **BORDERS** - Everything has a visible black outline
2. **GRADIENTS** - Backgrounds are never flat
3. **SHADOWS** - Chunky, visible (2px 2px)
4. **YELLOW** - Primary action color throughout
5. **MONOSPACE** - Titles use monospace/Courier
6. **EMOJIS** - Use throughout for personality
7. **CIRCLES** - Avatars and indicators are round
8. **PILLS** - Buttons are fully rounded
9. **WINDOWS** - Content in "exe" windows
10. **FUN** - Playful, nostalgic, joyful!

## 🎵 Typography Scale

```
TITLES (Monospace/Courier):
28px Bold   → Large title
22px Bold   → Medium title  
18px Bold   → Small title

BODY (Sans-serif):
16px Regular → Large body
14px Regular → Medium body ← most common
12px Regular → Small body
11px Regular → Caption

BUTTON (Monospace):
16px Semibold, 1px letter-spacing
```

## 🌈 Color Palette Quick Grab

```css
/* Gradients */
background: linear-gradient(180deg, 
  #FFB6E1 0%,   /* Pink */
  #B6E5FF 50%,  /* Blue */
  #D4B5FF 100%  /* Purple */
);

/* UI Elements */
--window-bg: #F5F5F5;
--window-bg-alt: #FFFFFF;
--border: #000000;
--border-light: #CCCCCC;

/* Accents */
--yellow: #FFD700;
--pink: #FF69B4;
--blue: #00BFFF;
--purple: #9370DB;

/* Text */
--text-primary: #000000;
--text-secondary: #333333;
--text-muted: #666666;
```

## 📱 Layout Math

```
Screen Width: 375px (iPhone reference)
Window Margin: 16px both sides
Content Width: 343px (375 - 32)

Window Padding: 16px
Usable Content: 311px (343 - 32)

Album Art (Large): 80x80px
Album Art (Small): 60x60px
Avatar: 64x64px
Listening Badge: 24x24px
```

## ✨ Y2K Design Checklist

Visual Style:
- [ ] Bold outlines on all elements
- [ ] Soft pastel gradient backgrounds
- [ ] Window chrome with title bars
- [ ] Chunky drop shadows
- [ ] High-contrast text
- [ ] Glossy button effects (optional)

Typography:
- [ ] Monospace/Courier for titles
- [ ] Sans-serif for body text
- [ ] High readability maintained
- [ ] Letter-spacing on buttons

Colors:
- [ ] Bright saturated accents
- [ ] Yellow as primary action color
- [ ] Pink/blue/purple highlights
- [ ] Black borders everywhere
- [ ] Off-white surfaces

Interaction:
- [ ] Large tap targets (44px min)
- [ ] Clear hover/active states
- [ ] Playful micro-animations
- [ ] Emoji reactions
- [ ] Visual feedback on all actions

## 🎮 iPod Design Checklist

- [ ] Minimalist, focused layouts
- [ ] Album art prominence
- [ ] Clean information hierarchy  
- [ ] Monospace terminal fonts
- [ ] Efficient use of space
- [ ] Brushed metal textures (subtle grey)
- [ ] Simple, recognizable icons
- [ ] Black text on light backgrounds

## 🚀 Mockup Requirements

Provide:
1. Full explore page (stories + 4-5 cards)
2. Close-up of stories bar
3. Individual card variations (all 5 types)
4. Interaction states (hover, active, pressed)
5. Loading states
6. Optional: Friend detail modal

Formats:
- High-res PNG/JPG (@2x)
- Figma/Sketch source file
- Component specs for developers
- Interactive prototype (bonus!)

---

## 💡 Quick Tips

**Too Boring?** → Add more borders, brighter colors, more emojis
**Too Busy?** → Simplify borders, reduce shadow intensity
**Can't Read?** → Increase contrast, larger text, more whitespace
**Not Y2K Enough?** → More gradients, bolder borders, brighter yellow
**Not iPod Enough?** → More monospace fonts, cleaner layouts, center album art

---

**Remember:** This should feel like the early 2000s internet had a baby with an iPod Classic! 🎵✨

If you wouldn't see it on a GeoCities page or an iPod screen (adapted for modern color), rethink it!

