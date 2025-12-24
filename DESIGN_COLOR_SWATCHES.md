# Color Swatches Reference - Y2K/iPod Theme

## 🎨 Copy-Paste Ready Color Values

### Background Gradients

**Primary Gradient (Pink → Blue → Purple)**
```
Figma/Sketch: Linear Gradient 180°
Stop 1 (0%):   #FFB6E1  RGB(255, 182, 225)  - Soft Pink
Stop 2 (50%):  #B6E5FF  RGB(182, 229, 255)  - Soft Blue
Stop 3 (100%): #D4B5FF  RGB(212, 181, 255)  - Soft Purple
```

**Alternative Gradient 1 (Pink → Cyan)**
```
Stop 1: #FFB6E1  - Pink
Stop 2: #00CED1  - Cyan
```

**Alternative Gradient 2 (Purple → Yellow)**
```
Stop 1: #9370DB  - Purple
Stop 2: #FFD700  - Yellow
```

**Alternative Gradient 3 (Blue → Purple → Pink)**
```
Stop 1: #B6E5FF  - Blue
Stop 2: #9370DB  - Purple
Stop 3: #FF69B4  - Pink
```

---

### Window & Surface Colors

| Color Name | Hex | RGB | Usage |
|------------|-----|-----|-------|
| Window BG | `#F5F5F5` | `RGB(245, 245, 245)` | Primary card/window background |
| Window BG Alt | `#FFFFFF` | `RGB(255, 255, 255)` | Title bars, alternate panels |
| Semi-transparent | `rgba(255, 255, 255, 0.9)` | - | Overlay modals |
| Semi-transparent Dark | `rgba(245, 245, 245, 0.95)` | - | Content overlays |

---

### Borders & Outlines

| Color Name | Hex | RGB | Usage |
|------------|-----|-----|-------|
| Border Primary | `#000000` | `RGB(0, 0, 0)` | **Main borders - use everywhere!** |
| Border Light | `#CCCCCC` | `RGB(204, 204, 204)` | Subtle dividers |
| Border Muted | `#999999` | `RGB(153, 153, 153)` | Inactive elements |

**Border Width Reference:**
- Thin: 1px (dividers, subtle lines)
- Medium: 2px ← **DEFAULT** (cards, buttons, windows)
- Thick: 3px (active states, emphasis)

---

### Accent Colors (High Saturation!)

| Color Name | Hex | RGB | Pantone Equivalent | Usage |
|------------|-----|-----|-------------------|-------|
| **Accent Yellow** | `#FFD700` | `RGB(255, 215, 0)` | 109 C | **Primary action color** |
| Accent Yellow Dark | `#FFA500` | `RGB(255, 165, 0)` | 137 C | Hover states, emphasis |
| **Accent Pink** | `#FF69B4` | `RGB(255, 105, 180)` | 211 C | Hearts, likes, love |
| **Accent Blue** | `#00BFFF` | `RGB(0, 191, 255)` | 298 C | Links, info, cool actions |
| **Accent Purple** | `#9370DB` | `RGB(147, 112, 219)` | 2655 C | Special highlights, wow |
| **Accent Cyan** | `#00CED1` | `RGB(0, 206, 209)` | 319 C | Secondary accents |

---

### Text Colors

| Color Name | Hex | RGB | Usage |
|------------|-----|-----|-------|
| Text Primary | `#000000` | `RGB(0, 0, 0)` | Headlines, body text, main content |
| Text Secondary | `#333333` | `RGB(51, 51, 51)` | Subheadings, artist names |
| Text Muted | `#666666` | `RGB(102, 102, 102)` | Captions, metadata, less important |
| Text Light | `#999999` | `RGB(153, 153, 153)` | Timestamps, subtle labels |
| Text White | `#FFFFFF` | `RGB(255, 255, 255)` | Text on dark backgrounds |

**Opacity Modifiers:**
- Full: 100% (default)
- Caption: 70%
- Disabled: 50-60%

---

### Status & Feedback Colors

| Color Name | Hex | RGB | Usage |
|------------|-----|-----|-------|
| Success | `#00FF00` | `RGB(0, 255, 0)` | Success messages, confirmations |
| Danger | `#FF4444` | `RGB(255, 68, 68)` | Errors, close buttons, warnings |
| Warning | `#FFAA00` | `RGB(255, 170, 0)` | Alerts, cautions |

---

### Reaction Colors (Specialized)

| Reaction | Color | Hex | RGB |
|----------|-------|-----|-----|
| ❤️ Like | Pink | `#FF69B4` | `RGB(255, 105, 180)` |
| 🔥 Fire | Orange | `#FF4500` | `RGB(255, 69, 0)` |
| 😮 Wow | Purple | `#9370DB` | `RGB(147, 112, 219)` |
| 😂 Funny | Yellow | `#FFD700` | `RGB(255, 215, 0)` |

---

### Shadows & Effects

**Window/Card Shadow:**
```css
box-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
```
```
Figma: X=2, Y=2, Blur=4, Color=#000000 at 30%
```

**Button Shadow:**
```css
box-shadow: 2px 2px 3px rgba(0, 0, 0, 0.2);
```
```
Figma: X=2, Y=2, Blur=3, Color=#000000 at 20%
```

**Active/Listening Glow (Yellow):**
```css
box-shadow: 0 0 8px rgba(255, 215, 0, 0.8);
```
```
Figma: X=0, Y=0, Blur=8, Color=#FFD700 at 80%
```

**Light Shadow (Subtle):**
```css
box-shadow: 1px 1px 2px rgba(0, 0, 0, 0.1);
```

---

## 🎨 Figma Setup Instructions

### Creating the Color Palette

1. **Create Color Styles:**
   - Go to Assets → Team Library → Colors
   - Create folders: "Backgrounds", "Accents", "Text", "Status"

2. **Gradient Styles:**
   - Create new style → Fill → Gradient
   - Set to Linear, 180° (top to bottom)
   - Add color stops as specified above

3. **Name Convention:**
   ```
   Y2K/Background/Primary Gradient
   Y2K/Background/Window BG
   Y2K/Accent/Yellow
   Y2K/Accent/Pink
   Y2K/Text/Primary
   Y2K/Text/Muted
   Y2K/Border/Primary
   etc.
   ```

4. **Shadow Styles:**
   - Create effect style → Drop Shadow
   - Name: "Y2K/Shadow/Window"
   - Values: X=2, Y=2, Blur=4, Color=#000000/30%

---

## 🖌️ Photoshop/Illustrator Setup

### Swatches File

Save these as .aco (Photoshop) or .ase (Illustrator):

**Primary Palette:**
```
#FFD700 - Yellow (Primary Action)
#FF69B4 - Pink (Like/Love)
#00BFFF - Blue (Info)
#9370DB - Purple (Special)
#000000 - Black (Borders/Text)
#F5F5F5 - Grey (Surfaces)
#FFFFFF - White (Backgrounds)
```

**Gradients:**
Create gradient presets for each background gradient

---

## 📱 CSS Variables (for Web Reference)

```css
:root {
  /* Backgrounds */
  --bg-gradient-start: #FFB6E1;
  --bg-gradient-mid: #B6E5FF;
  --bg-gradient-end: #D4B5FF;
  --window-bg: #F5F5F5;
  --window-bg-alt: #FFFFFF;
  
  /* Borders */
  --border-primary: #000000;
  --border-light: #CCCCCC;
  --border-muted: #999999;
  
  /* Accents */
  --accent-yellow: #FFD700;
  --accent-yellow-dark: #FFA500;
  --accent-pink: #FF69B4;
  --accent-blue: #00BFFF;
  --accent-purple: #9370DB;
  --accent-cyan: #00CED1;
  
  /* Text */
  --text-primary: #000000;
  --text-secondary: #333333;
  --text-muted: #666666;
  --text-light: #999999;
  --text-white: #FFFFFF;
  
  /* Status */
  --status-success: #00FF00;
  --status-danger: #FF4444;
  --status-warning: #FFAA00;
  
  /* Shadows */
  --shadow: rgba(0, 0, 0, 0.2);
  --shadow-dark: rgba(0, 0, 0, 0.3);
  --shadow-light: rgba(0, 0, 0, 0.1);
  --glow-yellow: rgba(255, 215, 0, 0.8);
}
```

---

## 🎨 React Native Color Export (From Codebase)

```typescript
export const colors = {
  backgroundGradient: {
    start: '#FFB6E1',
    middle: '#B6E5FF',
    end: '#D4B5FF',
  },
  windowBg: '#F5F5F5',
  windowBgAlt: '#FFFFFF',
  border: '#000000',
  borderLight: '#CCCCCC',
  borderMuted: '#999999',
  accentYellow: '#FFD700',
  accentYellowDark: '#FFA500',
  accentPink: '#FF69B4',
  accentBlue: '#00BFFF',
  accentPurple: '#9370DB',
  accentCyan: '#00CED1',
  textPrimary: '#000000',
  textSecondary: '#333333',
  textMuted: '#666666',
  textLight: '#999999',
  textWhite: '#FFFFFF',
  danger: '#FF4444',
  success: '#00FF00',
  warning: '#FFAA00',
  shadow: 'rgba(0, 0, 0, 0.2)',
  shadowLight: 'rgba(0, 0, 0, 0.1)',
  reactionLike: '#FF69B4',
  reactionFire: '#FF4500',
  reactionWow: '#9370DB',
  reactionFunny: '#FFD700',
};
```

---

## 🌈 Color Accessibility Notes

**Contrast Ratios (WCAG AA):**
- Black (#000000) on White (#FFFFFF): 21:1 ✅ AAA
- Black (#000000) on Grey (#F5F5F5): 20.4:1 ✅ AAA
- Black (#000000) on Yellow (#FFD700): 10.8:1 ✅ AA Large Text
- White (#FFFFFF) on Pink (#FF69B4): 3.3:1 ⚠️ AA Large Text only
- White (#FFFFFF) on Purple (#9370DB): 4.2:1 ✅ AA

**Recommendations:**
- Use Black text on Yellow buttons ✅
- Use Black text on Pink backgrounds (or darken pink)
- Use White text on Purple only for large text
- Primary body text: always Black on White/Grey ✅

---

## 🎨 Color Psychology (Y2K Edition)

| Color | Emotion | Use For |
|-------|---------|---------|
| Yellow | Energy, Fun, Joy | Primary actions, "Play", emphasis |
| Pink | Love, Friendship | Likes, social features, hearts |
| Blue | Trust, Calm | Info, links, secondary actions |
| Purple | Creative, Magical | Special features, surprises |
| Cyan | Fresh, Modern | Accents, highlights |
| Black | Bold, Strong | Structure, readability, authority |

---

## 📊 Color Usage Guidelines

**Yellow (#FFD700) - Most Important Color**
- Primary action buttons (Play, Submit, Confirm)
- Active "listening now" indicators
- Highlights and CTAs
- Use sparingly for maximum impact!

**Pink (#FF69B4)**
- Like/heart reactions
- Social/friendship features
- Romantic/warm moments

**Blue (#00BFFF)**
- Informational elements
- Links and navigation
- Secondary actions (Save, Info)

**Purple (#9370DB)**
- Special content (Wow reactions)
- Premium/unique features
- Occasional variety

**Black (#000000) - Required Everywhere**
- ALL borders (2-3px)
- Primary text
- Creates the Y2K look!

**White/Grey (#FFFFFF, #F5F5F5)**
- Content backgrounds
- Breathing room
- Clean, readable surfaces

---

## ✅ Quick Color Checklist

When designing, ensure:
- [ ] Background has pastel gradient
- [ ] All cards/windows have 2px black border
- [ ] Yellow is used for primary actions
- [ ] Text is black on light backgrounds
- [ ] Reactions use their specific colors
- [ ] "Listening now" has yellow glow
- [ ] Buttons have chunky shadows
- [ ] Active states use brighter colors
- [ ] Everything feels bright and playful!

---

**Pro Tip:** If you're unsure about a color choice, err on the side of:
1. **More contrast** (darker borders, brighter accents)
2. **More saturation** (Y2K wasn't subtle!)
3. **More yellow** (it's the star of the show)

Remember: This is Y2K - BOLD is BEAUTIFUL! 🌟✨

