# Frontend Design Specification: Explore/Home Page
## Y2K & iPod Aesthetic - Social Music App

---

## 🎯 Project Overview

Create high-fidelity mockups for the **Explore/Home page** of a social music application that combines Y2K nostalgia with iPod-inspired design. The app allows users to discover music through their friends' listening activity, trending tracks, and curated content cards.

**Key Aesthetic Goals:**
- Y2K nostalgia (late 90s/early 2000s internet aesthetic)
- iPod Classic design language (click wheel, brushed metal, clean interfaces)
- Windows 98/XP window chrome elements
- Bold borders, playful gradients, retro UI patterns

---

## 🎨 Design System

### Color Palette

**Background Gradients** (Multi-stop, soft and dreamy)
```
Primary Gradient:
- Start: #FFB6E1 (Soft Pink)
- Middle: #B6E5FF (Soft Blue)  
- End: #D4B5FF (Soft Purple)

Alternative gradients for variety:
- Pink → Cyan
- Purple → Yellow
- Blue → Purple → Pink
```

**Window & Card Backgrounds**
```
- Primary Window BG: #F5F5F5 (Light grey/pale pastel)
- Alt Window BG: #FFFFFF (Pure white)
- Semi-transparent overlays: rgba(255, 255, 255, 0.9)
```

**Borders & Outlines**
```
- Primary Border: #000000 (1-3px solid black - crucial for Y2K look)
- Light Border: #CCCCCC
- Muted Border: #999999
```

**Accent Colors**
```
- Yellow: #FFD700 (Primary action color)
- Yellow Dark: #FFA500 (Hover states)
- Pink: #FF69B4 (Hearts, likes)
- Blue: #00BFFF (Links, info)
- Purple: #9370DB (Special highlights)
- Cyan: #00CED1 (Secondary accents)
```

**Text Colors**
```
- Primary: #000000 (Black)
- Secondary: #333333
- Muted: #666666
- Light: #999999
- White: #FFFFFF (for dark backgrounds)
```

**Status & Feedback**
```
- Success: #00FF00 (Bright green)
- Danger: #FF4444
- Warning: #FFAA00
```

### Typography

**Font Families**
- **Titles/Headings:** Monospace/Courier (terminal/command-line feel)
- **Body Text:** System Sans-Serif (readable, clean)
- **Special UI:** Pixelated fonts for retro touches (optional)

**Type Scale**
```
Title Large: 28px, Bold 700, Monospace, Letter-spacing: 0.5px
Title Medium: 22px, Bold 700, Monospace, Letter-spacing: 0.5px
Title Small: 18px, Semibold 600, Monospace

Body Large: 16px, Regular 400, Sans-serif
Body Medium: 14px, Regular 400, Sans-serif
Body Small: 12px, Regular 400, Sans-serif

Caption: 11px, Regular 400, Sans-serif, 70% opacity

Button: 16px, Semibold 600, Monospace, Letter-spacing: 1px
```

### Spacing System
```
XS: 4px
SM: 8px
MD: 16px
LG: 24px
XL: 32px
XXL: 48px
```

### Border Radius
```
Small: 4px
Medium: 8px
Large: 12px
XL: 16px
Pill: 999px (fully rounded)
Window: 8px (Windows 98-style rounded rectangles)
```

### Border Widths
```
Thin: 1px
Medium: 2px (primary for windows/cards)
Thick: 3px (emphasis, active states)
```

### Shadows & Depth
```
Window Shadow: 
- offset: (2px, 2px)
- blur: 4px
- color: rgba(0, 0, 0, 0.3)

Button Shadow:
- offset: (2px, 2px)
- blur: 3px
- color: rgba(0, 0, 0, 0.2)

Active Glow (for "now listening"):
- color: #FFD700 (yellow)
- blur: 8px
- opacity: 0.8
```

---

## 📱 Layout Structure

### Screen Hierarchy

```
┌─────────────────────────────────────────┐
│  [Gradient Background]                  │
│  ┌───────────────────────────────────┐  │
│  │ Window: "Explore.exe" 🔍          │  │
│  │ ┌─────────────────────────────┐   │  │
│  │ │ Stories Bar (Horizontal)    │   │  │
│  │ │ [Friend] [Friend] [Friend]  │   │  │
│  │ └─────────────────────────────┘   │  │
│  │ ────────────────────────────────  │  │
│  │ ┌─────────────────────────────┐   │  │
│  │ │ Scrollable Feed              │   │  │
│  │ │                              │   │  │
│  │ │ [SOTD Card]                  │   │  │
│  │ │ [Trending Card]              │   │  │
│  │ │ [Season Card]                │   │  │
│  │ │ [Breaking Out Card]          │   │  │
│  │ │ [Game Highlight Card]        │   │  │
│  │ │ ...                          │   │  │
│  │ └─────────────────────────────┘   │  │
│  └───────────────────────────────────┘  │
│                                         │
└─────────────────────────────────────────┘
```

### Window Chrome (Win98/XP Inspired)

All content is contained within a "window" frame:

**Title Bar:**
- Height: 32px
- Background: White (#FFFFFF)
- Border-bottom: 1px solid black
- Left side: Icon (emoji) + Title text ("Explore.exe")
- Right side: Window controls (minimize, maximize, close buttons)
- Font: Monospace, 14px, Semibold

**Window Container:**
- Background: #F5F5F5
- Border: 2px solid black
- Border-radius: 8px
- Margin: 16px from screen edges
- Shadow: 2px 2px 4px rgba(0,0,0,0.3)

**Content Area:**
- Padding: 16px
- Contains all interactive elements

---

## 🎵 Component Specifications

### 1. Stories Bar (Friend Activity)

**Purpose:** Show friends' current/recent listening activity

**Layout:**
- Horizontal scrollable row
- Fixed height: ~120px
- Padding: 8px vertical, 16px horizontal
- Gap between items: 16px

**Story Item:**
```
┌──────────────┐
│   ┌──────┐   │
│   │Avatar│   │ ← 64x64px circle
│   │      │   │ ← 2-3px border (yellow if active)
│   └──────┘   │ ← Glow effect if "listening now"
│   Username   │ ← 11px, truncated
└──────────────┘
```

**Avatar Container:**
- Size: 64x64px
- Border-radius: 50% (perfect circle)
- Border: 2px solid #999999 (default)
- Border: 3px solid #FFD700 (if actively listening now)
- Glow: 0 0 8px rgba(255, 215, 0, 0.8) (if active)

**Listening Indicator:**
- Position: Bottom-right corner of avatar
- Size: 24x24px circle
- Background: #FFD700 (yellow)
- Border: 1px solid black
- Content: 🎵 emoji (12px)

**Username:**
- Font: 11px, Regular, Sans-serif
- Color: #333333
- Max-width: 70px
- Text-align: center
- Truncate with ellipsis

**States:**
- Default: Muted border, no glow
- Listening Now: Yellow border, yellow glow, indicator badge
- Pressed: Opacity 0.7

### 2. Feed Cards (5 Types)

All cards share:
- Window chrome (title bar + content)
- 2px solid black border
- 8px border radius
- White/off-white background
- Shadow: 2px 2px 4px rgba(0,0,0,0.3)
- Margin-bottom: 16px
- Padding: 16px (content area)

---

#### 2a. SOTD Card (Song of the Day)

**Title Bar:** "SOTD.exe 🎵"

**Content Layout:**
```
┌─────────────────────────────────────────┐
│ Author Name              Song of the Day│ ← Row 1
├─────────────────────────────────────────┤
│  ┌────┐  Track Name                     │ ← Row 2
│  │Art │  Artist Name                    │
│  │80px│  "Caption text here..."         │
│  └────┘                                  │
├─────────────────────────────────────────┤
│  [▶ Play] [💾 Save] [+ Playlist]        │ ← Row 3: Actions
├─────────────────────────────────────────┤
│  ❤️ 23  🔥 45  😮 12  😂 8             │ ← Row 4: Reactions
└─────────────────────────────────────────┘
```

**Row 1: Author Row**
- Flexbox: space-between
- Left: Author name (14px, Bold 600)
- Right: "Song of the Day" (11px, Muted)

**Row 2: Track Info**
- Album art: 80x80px, 8px border-radius, 1px border
- Track name: 18px, Bold 600
- Artist: 14px, Regular, #333
- Caption: 12px, Regular, #666, max 2 lines

**Row 3: Track Actions**
- 3 small buttons side-by-side
- Button style: 36px height, pill-shaped, 2px border
- Icons + text or just icons
- Gap: 8px

**Row 4: Reactions**
- Horizontal row of reaction counts
- Each: Emoji (16px) + count (14px)
- Tappable to add/remove reaction
- Highlight user's reaction (yellow background)

---

#### 2b. Season Card (Playlist/Collection)

**Title Bar:** "Season.exe 🍂"

**Content Layout:**
```
┌─────────────────────────────────────────┐
│ Author Name                 Season Post │
│ "Season Title (Optional)"               │
├─────────────────────────────────────────┤
│  ┌────┐  Track 1 Name                   │
│  │Art │  Artist Name                    │
│  └────┘                                  │
│  ┌────┐  Track 2 Name                   │
│  │Art │  Artist Name                    │
│  └────┘                                  │
│  ┌────┐  Track 3 Name                   │
│  │Art │  Artist Name                    │
│  └────┘                                  │
│  ...                                     │
├─────────────────────────────────────────┤
│  ❤️ 156  🔥 89  😮 45  😂 23           │
└─────────────────────────────────────────┘
```

**Header:**
- Author + "Season Post" label
- Optional title (if provided by user)

**Track List:**
- Each track: 60x60px album art + name + artist
- Stacked vertically, gap: 12px
- Show 3-5 tracks, scroll if more

**Interactions:**
- Tap individual track → play snippet or track detail
- Tap card → view full season/playlist

---

#### 2c. Trending Card (Algorithmic Feed)

**Title Bar:** "Trending.exe 🔥"

**Content Layout:**
```
┌─────────────────────────────────────────┐
│ Trending Right Now 🎯                   │
├─────────────────────────────────────────┤
│  1  ┌────┐  Track Name                  │
│     │Art │  Artist                      │
│     └────┘  ❤️ 234  🔥 156             │
├─────────────────────────────────────────┤
│  2  ┌────┐  Track Name                  │
│     │Art │  Artist                      │
│     └────┘  ❤️ 198  🔥 142             │
├─────────────────────────────────────────┤
│  3  ┌────┐  Track Name                  │
│     │Art │  Artist                      │
│     └────┘  ❤️ 176  🔥 128             │
└─────────────────────────────────────────┘
```

**Features:**
- Numbered list (1, 2, 3...)
- 60x60px album art
- Track + artist info
- Inline reaction counts
- Top 3-5 tracks

---

#### 2d. Breaking Out Card (Emerging Artists)

**Title Bar:** "Breaking Out.exe 📈"

**Content Layout:**
```
┌─────────────────────────────────────────┐
│ Artists on the Rise 🌟                  │
├─────────────────────────────────────────┤
│  ┌────┐  Track Name                     │
│  │Art │  Artist Name                    │
│  └────┘  ↗️ +245% this week             │
│          ❤️ 89  🔥 45                   │
├─────────────────────────────────────────┤
│  ┌────┐  Track Name                     │
│  │Art │  Artist Name                    │
│  └────┘  ↗️ +189% this week             │
│          ❤️ 67  🔥 34                   │
└─────────────────────────────────────────┘
```

**Features:**
- Growth label (e.g., "+245% this week")
- Green/yellow accent for growth indicator
- 2-3 tracks per card

---

#### 2e. Game Highlight Card (Music Games)

**Title Bar:** "Game Highlights.exe 🎮"

**Content Layout:**
```
┌─────────────────────────────────────────┐
│ Today's Music Challenge 🏆              │
├─────────────────────────────────────────┤
│ Most Missed Track 😅                    │
│  ┌────┐  Track Name                     │
│  │Art │  Artist Name                    │
│  └────┘  87% missed this one!           │
│          ❤️ 145  🔥 89                  │
├─────────────────────────────────────────┤
│ Most Guessed Track ✅                   │
│  ┌────┐  Track Name                     │
│  │Art │  Artist Name                    │
│  └────┘  92% got it right!              │
│          ❤️ 234  🔥 156                 │
└─────────────────────────────────────────┘
```

**Features:**
- Two sections: most missed + most guessed
- Percentage/stat labels
- Trophy/game emojis
- Optional: CTA button to "Play Today's Challenge"

---

### 3. Reaction Bar Component

**Layout:**
```
┌─────────────────────────────────────┐
│  ❤️ 23    🔥 45    😮 12    😂 8   │
└─────────────────────────────────────┘
```

**Reaction Button:**
- Size: ~40px tap target
- Emoji: 16-18px
- Count: 14px, next to emoji
- Gap between reactions: 12-16px

**States:**
- Default: Grey/muted (#666)
- Active (user reacted): 
  - Background: Yellow (#FFD700)
  - Border: 2px solid black
  - Border-radius: pill (999px)
  - Padding: 4px 8px

**Interaction:**
- Tap to add reaction (if not reacted)
- Tap to remove reaction (if already reacted)
- Animate count change

**Types:**
- ❤️ LIKE (Pink #FF69B4)
- 🔥 FIRE (Orange #FF4500)
- 😮 WOW (Purple #9370DB)
- 😂 FUNNY (Yellow #FFD700)

---

### 4. Buttons (Y2K Button Component)

**Variants:**

**Primary:**
- Background: #F5F5F5 (light grey)
- Border: 2px solid black
- Text: Black
- Border-radius: Pill (999px)

**Secondary:**
- Background: White
- Border: 2px solid #999
- Text: #333

**Accent:**
- Background: #FFD700 (yellow)
- Border: 2px solid black
- Text: Black

**Sizes:**
- Small: 36px height, 12-16px padding horizontal
- Medium: 48px height, 16-24px padding
- Large: 56px height, 24-32px padding

**States:**
- Default: Solid shadow (2px 2px 3px)
- Hover: Slightly darker, shadow shifts
- Active/Pressed: Opacity 0.7, shadow reduces
- Disabled: Opacity 0.5, greyed out

**Loading State:**
- Show spinner/loading indicator
- Disable interaction

---

### 5. Track Actions (Action Bar)

**Layout:**
```
┌────────────────────────────────────┐
│  [▶ Play]  [💾 Save]  [+ Playlist] │
└────────────────────────────────────┘
```

**Button Style:**
- Small size (36px height)
- Icon + text or icon only
- Accent variant (yellow) for primary action (Play)
- Secondary variant for others

**Actions:**
1. **Play Snippet:** Play 15-30s preview
2. **Save Track:** Add to user's Spotify library
3. **Add to Playlist:** Open playlist picker modal

---

## 🎭 Interaction & Animation Notes

### Micro-interactions

1. **Story Avatar Tap:**
   - Scale down 0.95
   - Open modal with friend's recent listening

2. **Card Tap:**
   - Subtle scale down (0.98)
   - Navigate to detailed view

3. **Button Press:**
   - Opacity 0.7
   - Shadow reduces (1px 1px)

4. **Reaction Add:**
   - Pop animation (scale 1 → 1.2 → 1)
   - Count increments with slide-up animation

5. **Pull to Refresh:**
   - Show loading spinner (yellow color)
   - Refresh both stories and feed

### Loading States

- **Stories Loading:** Small spinner in stories bar area
- **Feed Loading:** Large centered spinner
- **Individual Card Loading:** Skeleton/placeholder state

### Empty States

- **No Stories:** "No friends listening right now 🎵"
- **No Feed:** "Check back soon for updates! 🌟"

---

## 📐 Responsive Considerations

**Mobile (Primary Target):**
- Window margin: 16px
- Cards: Full width minus margins
- Stories: Horizontal scroll
- Feed: Vertical scroll

**Tablet (Optional):**
- Window margin: 24-32px
- Cards: Max-width 600px, centered
- More whitespace

---

## 🎨 Y2K & iPod Design Details

### Y2K Elements to Emphasize:

1. **Bold Black Borders:** Everything has visible borders
2. **Gradients Everywhere:** Backgrounds are never flat
3. **Bright Accent Colors:** Yellow, pink, cyan - high saturation
4. **Playful Emojis:** Use throughout for personality
5. **Chunky Shadows:** Visible, not subtle
6. **Comic Sans Energy:** (but use monospace for authenticity)
7. **Windows 98 Chrome:** Title bars, window controls
8. **Glossy Effects:** Optional - subtle sheens on buttons
9. **Pixel Art Touches:** Consider pixelated icons/borders

### iPod Elements to Emphasize:

1. **Click Wheel Inspiration:** Circular navigation elements
2. **Brushed Metal Texture:** Subtle grey backgrounds
3. **Minimalist Layout:** Clean, focused content
4. **Monospace Fonts:** Command-line aesthetic for titles
5. **High Contrast:** Black text on light backgrounds
6. **Simple Icons:** Clear, recognizable symbols
7. **Album Art Prominence:** Large, centered artwork
8. **Efficient Use of Space:** Compact but readable

---

## 📊 Data Structure Reference

### FriendStory
```typescript
{
  friend: {
    id: string
    displayName: string | null
    username: string | null
    avatarUrl: string | null
  }
  isListeningNow: boolean
  currentTrack: TrackSummary | null
  recentTracks: TrackSummary[]
}
```

### TrackSummary
```typescript
{
  id: number
  spotifyTrackId: string
  name: string
  artistName: string
  albumName: string | null
  albumArtUrl: string | null
  durationMs: number | null
  previewUrl: string | null
  highlightStartMs: number | null
}
```

### ReactionsSummary
```typescript
{
  total: number
  countsByType: {
    LIKE: number
    FIRE: number
    WOW: number
    FUNNY: number
  }
  currentUserReaction: 'LIKE' | 'FIRE' | 'WOW' | 'FUNNY' | null
}
```

### Card Types
```typescript
type ExploreCard = 
  | SOTDCard      // Song of the Day post
  | SeasonCard    // Playlist/collection post
  | TrendingCard  // Algorithmic trending tracks
  | BreakingOutCard  // Emerging artists
  | GameHighlightCard  // Game statistics
```

---

## ✅ Mockup Deliverables

Please provide the following mockups:

### 1. Primary Explore Screen
- Full page view with Stories Bar + Feed
- Show at least 3-4 different card types
- Include window chrome, gradient background
- Show realistic content (track names, artwork, reactions)

### 2. Stories Bar Detail
- Close-up of Stories Bar
- Show mix of active (listening now) and inactive friends
- Demonstrate border/glow effects

### 3. Individual Card Variations
- SOTD Card (with caption)
- Season Card (3-5 tracks)
- Trending Card (top 5)
- Breaking Out Card (2-3 tracks with growth labels)
- Game Highlight Card (both sections)

### 4. Interaction States
- Button hover/active states
- Reaction bar with active reaction
- Card pressed state
- Loading states

### 5. Modal/Detail Views (if time permits)
- Friend listening detail modal
- Track detail view
- Playlist picker modal

---

## 🎯 Key Success Criteria

Your mockups should:

1. ✅ **Feel immediately nostalgic** - Y2K vibes should be obvious
2. ✅ **Be highly functional** - Clear information hierarchy
3. ✅ **Use bold borders** - Everything outlined in black
4. ✅ **Have playful gradients** - Soft pastels in backgrounds
5. ✅ **Include window chrome** - Win98/XP inspired title bars
6. ✅ **Be touch-friendly** - Large tap targets (44px minimum)
7. ✅ **Show personality** - Emojis, playful copy, fun details
8. ✅ **Be readable** - Despite retro style, text must be legible
9. ✅ **Feel cohesive** - Consistent spacing, borders, shadows
10. ✅ **Inspire joy** - This should be fun to look at!

---

## 🛠️ Technical Implementation Notes

**Framework:** React Native (Expo)
**Components Available:**
- View, Text, Image, ScrollView, TouchableOpacity
- LinearGradient (expo-linear-gradient)
- Custom Window component with title bar
- Custom Y2KButton component
- ReactionBar, StoriesBar, TrackActions components

**Styling Approach:**
- StyleSheet.create() for all styles
- Theme system with colors, spacing, typography exports
- Flexbox for layouts
- Platform-specific considerations for iOS/Android

---

## 📞 Questions to Address in Mockups

1. How does the page look on first load (with content)?
2. What happens when a user taps a story avatar?
3. How do reactions feel when tapped?
4. What does the pull-to-refresh look like?
5. How much vertical space does each card type need?
6. Can you read all text clearly?
7. Do the colors feel Y2K enough?
8. Is the iPod influence visible?

---

## 🎨 Inspiration References

**Y2K Aesthetics:**
- Windows 98/ME/XP interfaces
- Early 2000s personal websites (GeoCities, Myspace)
- MSN Messenger, AIM chat windows
- Neopets, Gaia Online
- MTV2 graphics, Cartoon Network bumpers
- Lisa Frank color palettes

**iPod Design:**
- iPod Classic (3rd-5th gen)
- iTunes (early versions)
- Minimalist music players
- Monochrome LCD displays (translated to modern color)

**Modern References:**
- Y2K aesthetic revival on TikTok/Instagram
- Vaporwave visual style
- Retrowave UI designs
- Spotify's playful approach to music sharing

---

## 📝 Notes for Design Handoff

- Use realistic track names and artist names (popular songs)
- Include realistic reaction counts (10-500 range)
- Show variety in album artwork
- Use real user avatars or diverse placeholder avatars
- Ensure all emojis render clearly
- Consider light/dark mode variations (light mode primary)
- Design at @2x resolution for Retina displays
- Provide component specifications for implementation

---

**Design Tool Recommendations:**
- Figma (preferred - easy collaboration)
- Sketch
- Adobe XD
- Framer (for interactive prototypes)

**Export Requirements:**
- PNG/JPG for static mockups (@2x resolution)
- Figma/Sketch file for developer handoff
- Component library/design system documentation
- Interactive prototype (bonus!)

---

## 🚀 Next Steps After Mockup Approval

1. Design system implementation in code
2. Component library development
3. Animation/interaction prototyping
4. User testing with mockups
5. Iterate based on feedback
6. Final implementation

---

**Contact:** [Your email/Slack/Discord]
**Timeline:** [Expected delivery date]
**Questions:** Please reach out with any clarifications needed!

---

*Let's make something that feels like the early 2000s internet had a baby with an iPod Classic! 🎵✨*

