# User Flows & Interactions - Explore Page

## 🎯 Overview

This document outlines the user interactions, flows, and expected behaviors for the Explore/Home page mockups.

---

## 📱 Primary User Flows

### Flow 1: Viewing Friend Activity

```
START → Open App
  ↓
Land on Explore Page
  ↓
View Stories Bar (Friend Activity)
  ↓
┌─────────────────────────────────┐
│ 👤 Sarah  👤 Mike  👤 Alex     │ ← Yellow glow = listening now
│  [active]  [active] [inactive] │
└─────────────────────────────────┘
  ↓
Tap on Sarah's Avatar
  ↓
┌────────────────────────────────────┐
│ Modal: Sarah's Listening Activity  │
│ ┌────────────────────────────────┐ │
│ │ 🎵 Currently Playing:          │ │
│ │ [Album Art] Track Name         │ │
│ │            Artist Name         │ │
│ │ ▶ Play Snippet                 │ │
│ ├────────────────────────────────┤ │
│ │ Recently Played:               │ │
│ │ • Track 1 (2 min ago)          │ │
│ │ • Track 2 (5 min ago)          │ │
│ │ • Track 3 (12 min ago)         │ │
│ └────────────────────────────────┘ │
│ [Close]                            │
└────────────────────────────────────┘
  ↓
Close Modal or Play Track
  ↓
Return to Explore Page
```

**Interaction Details:**
- **Tap Story Avatar:** Opens modal with slide-up animation
- **Tap Track:** Plays 30-second snippet
- **Swipe Down:** Close modal
- **Tap Outside:** Close modal

---

### Flow 2: Discovering & Reacting to SOTD

```
START → Scrolling Explore Feed
  ↓
See SOTD Card
┌──────────────────────────────────┐
│ 🎵 SOTD.exe                  [×] │
│ ┌────────────────────────────┐   │
│ │ @musiclover • Song of Day  │   │
│ │ [🎨] "Blinding Lights"     │   │
│ │ [Art] The Weeknd           │   │
│ │      "This song is fire!"  │   │
│ │ [▶Play][💾Save][+List]    │   │
│ │ ❤️23 🔥45 😮12 😂8        │   │
│ └────────────────────────────┘   │
└──────────────────────────────────┘
  ↓
User Actions (Choose One or Multiple):
  ↓
┌───────────────────┬───────────────────┬──────────────────┐
│ A) Play Snippet   │ B) Add Reaction   │ C) Save to Spotify│
└───────────────────┴───────────────────┴──────────────────┘
         ↓                   ↓                    ↓
    ┌────────┐        ┌─────────┐         ┌──────────┐
    │ 🎵 15s │        │ Tap 🔥  │         │ ✅ Saved │
    │ plays  │        │ ───────→│         │ to Liked │
    │ Audio  │        │ Count:  │         │ Songs    │
    │ progress│        │ 45→46   │         └──────────┘
    └────────┘        │ Yellow  │
                      │ pill BG │
                      └─────────┘
         ↓                   ↓                    ↓
    User can          User can               User can
    save/like         tap again              add to
    after play        to remove              playlist
```

**Interaction Details:**

**A) Play Snippet:**
- Tap ▶ Play button
- Button changes to ⏸ Pause
- Show audio progress bar (optional)
- Play 15-30 second highlight
- Auto-stop at end

**B) Add Reaction:**
- Tap any emoji (❤️ 🔥 😮 😂)
- Animate: scale 1→1.2→1 (pop effect)
- Add yellow pill background
- Increment count with slide-up animation
- Tap again to remove (reverse animation)
- Can only have one reaction per item

**C) Save Track:**
- Tap 💾 Save button
- Show loading spinner briefly
- Button changes to ✅ Saved
- Success feedback (optional toast)
- Persists across sessions

---

### Flow 3: Exploring Season Playlist

```
START → See Season Card in Feed
  ↓
┌──────────────────────────────────┐
│ 🍂 Season.exe                [×] │
│ ┌────────────────────────────┐   │
│ │ @djmaster • Season Post    │   │
│ │ "Summer Vibes 2024"        │   │
│ ├────────────────────────────┤   │
│ │ [Art] Track 1 • Artist 1   │   │
│ │ [Art] Track 2 • Artist 2   │   │
│ │ [Art] Track 3 • Artist 3   │   │
│ │ [Art] Track 4 • Artist 4   │   │
│ ├────────────────────────────┤   │
│ │ ❤️156 🔥89 😮45 😂23      │   │
│ └────────────────────────────┘   │
└──────────────────────────────────┘
  ↓
User Options:
  ↓
┌────────────┬──────────────┬───────────────┐
│ A) Tap     │ B) Tap       │ C) Tap Card   │
│ Individual │ Reaction     │ Body          │
│ Track      │              │               │
└────────────┴──────────────┴───────────────┘
     ↓              ↓              ↓
  Play that    Add reaction   View full
  track's      to the whole   playlist
  snippet      season post    detail page
     ↓              ↓              ↓
  [Audio]    [Counts update]  [Navigate]
```

**Interaction Details:**
- **Tap Track Row:** Play that specific track's snippet
- **Tap Reaction:** React to the whole season/collection
- **Tap Card Header/Body:** Navigate to full season detail view
- **Long Press Track (optional):** Show track actions menu

---

### Flow 4: Pull to Refresh

```
START → At top of Explore Feed
  ↓
User pulls down
  ↓
┌──────────────────────────────────┐
│        ↓  ↓  ↓                   │ ← Pull indicator
│     [🔄 Loading...]              │
│ ┌────────────────────────────┐   │
│ │ Stories Bar                │   │ ← Spinner shown
│ └────────────────────────────┘   │
│ ────────────────────────────── │
│ [🔄 Refreshing Feed...]        │
│ [Loading...]                    │
└──────────────────────────────────┘
  ↓
API Calls Complete
  ↓
┌──────────────────────────────────┐
│ ✨ Updated!                      │
│ ┌────────────────────────────┐   │
│ │ 👤 New friend online!      │   │ ← New stories
│ │ 👤 👤 👤                   │   │
│ └────────────────────────────┘   │
│ ────────────────────────────── │
│ [New SOTD Card]                │ ← New/updated feed
│ [Updated Trending]             │
└──────────────────────────────────┘
```

**Interaction Details:**
- Pull down gesture at top of scroll
- Show loading spinner (yellow #FFD700)
- Refresh both stories AND feed
- Animate new content appearing
- Scroll back to top smoothly

---

### Flow 5: Trending Track Discovery

```
START → See Trending Card
  ↓
┌──────────────────────────────────┐
│ 🔥 Trending.exe              [×] │
│ ┌────────────────────────────┐   │
│ │ Trending Right Now 🎯      │   │
│ ├────────────────────────────┤   │
│ │ 1 [Art] Track Name         │   │
│ │        Artist              │   │
│ │        ❤️234 🔥156        │   │
│ ├────────────────────────────┤   │
│ │ 2 [Art] Track Name         │   │
│ │        Artist              │   │
│ │        ❤️198 🔥142        │   │
│ ├────────────────────────────┤   │
│ │ 3 [Art] Track Name         │   │
│ │        Artist              │   │
│ │        ❤️176 🔥128        │   │
│ └────────────────────────────┘   │
└──────────────────────────────────┘
  ↓
Tap on Track #1
  ↓
Options:
┌────────────────────────────────────┐
│ A) Play snippet immediately        │
│ B) Show track detail modal         │
│ C) Add reaction inline             │
└────────────────────────────────────┘
  ↓
[Chosen interaction executes]
```

---

## 🎨 State Diagrams

### Story Avatar States

```
┌─────────────┐
│   INITIAL   │ ← Friend not listening recently
│ ┌─────────┐ │   Border: Grey (#999)
│ │   👤    │ │   No glow
│ └─────────┘ │
│  Username   │
└─────────────┘
        ↓ (Friend starts listening)
        ↓
┌─────────────┐
│   ACTIVE    │ ← Friend listening NOW
│ ┌─────────┐ │   Border: Yellow (#FFD700) 3px
│ │   👤    │ │   Glow: Yellow 8px
│ │     🎵  │ │   Badge: 🎵 indicator
│ └─────────┘ │
│  Username   │
└─────────────┘
        ↓ (User taps)
        ↓
┌─────────────┐
│   PRESSED   │ ← User tapping avatar
│ ┌─────────┐ │   Opacity: 0.7
│ │   👤    │ │   Scale: 0.95
│ │     🎵  │ │
│ └─────────┘ │
│  Username   │
└─────────────┘
        ↓ (Tap released)
        ↓
┌────────────────────────────────────┐
│         MODAL OPENED               │ ← Friend detail view
│ [Shows listening activity]         │
└────────────────────────────────────┘
```

---

### Reaction Button States

```
┌──────────────┐
│   DEFAULT    │ ← User hasn't reacted
│   ❤️ 23      │   Text: #666 (grey)
│              │   Background: transparent
└──────────────┘
        ↓ (User taps)
        ↓
┌──────────────┐
│  ANIMATING   │ ← Pop animation
│   ❤️ 23      │   Scale: 1→1.2→1 (200ms)
│              │   Count increments
└──────────────┘
        ↓
        ↓
┌──────────────┐
│   ACTIVE     │ ← User has reacted
│ ┏━━━━━━━━━┓  │   Background: Yellow pill
│ ┃ ❤️ 24  ┃  │   Border: 2px black
│ ┗━━━━━━━━━┛  │   Text: Black
└──────────────┘
        ↓ (User taps again)
        ↓
┌──────────────┐
│  REMOVING    │ ← Reverse animation
│   ❤️ 23      │   Scale: 1→0.8→1
│              │   Count decrements
└──────────────┘
        ↓
        ↓
[Back to DEFAULT state]
```

---

### Button States

```
┌─────────────────┐
│    DEFAULT      │
│  ┏━━━━━━━━━┓   │ ← Border: 2px black
│  ┃ ▶ Play  ┃   │   Shadow: 2px 2px
│  ┗━━━━━━━━━┛   │   Background: Yellow
└─────────────────┘
        ↓ (Hover - Web/Desktop)
        ↓
┌─────────────────┐
│     HOVER       │
│  ┏━━━━━━━━━┓   │ ← Background: Darker yellow
│  ┃ ▶ Play  ┃   │   Shadow: 3px 3px (larger)
│  ┗━━━━━━━━━┛   │   Cursor: pointer
└─────────────────┘
        ↓ (Press)
        ↓
┌─────────────────┐
│    PRESSED      │
│  ┏━━━━━━━━━┓   │ ← Opacity: 0.7
│  ┃ ▶ Play  ┃   │   Shadow: 1px 1px (smaller)
│  ┗━━━━━━━━━┛   │   Scale: 0.98
└─────────────────┘
        ↓ (Release)
        ↓
┌─────────────────┐
│    LOADING      │
│  ┏━━━━━━━━━┓   │ ← Spinner shown
│  ┃  🔄     ┃   │   Button disabled
│  ┗━━━━━━━━━┛   │   Opacity: 0.8
└─────────────────┘
        ↓ (Action completes)
        ↓
┌─────────────────┐
│    SUCCESS      │
│  ┏━━━━━━━━━┓   │ ← Text changes
│  ┃ ✅ Saved┃   │   Brief animation
│  ┗━━━━━━━━━┛   │   Returns to DEFAULT
└─────────────────┘
```

---

## 🎭 Animations & Timing

### Entry Animations (When Screen Loads)

```
Timeline:
0ms   → Gradient background fades in
100ms → Window container slides up from bottom
200ms → Stories bar items fade in left-to-right (stagger 50ms each)
400ms → Feed cards fade in top-to-bottom (stagger 100ms each)
```

**Animation Specs:**
- **Fade In:** 0→1 opacity, 300ms, ease-out
- **Slide Up:** translateY(20px)→0, 400ms, ease-out
- **Stagger:** 50-100ms delay between items

---

### Tap Animations

**Quick Tap (Button, Reaction):**
```
Duration: 200ms
Scale: 1 → 0.95 → 1
Timing: ease-in-out
```

**Long Press (Optional - Future):**
```
Duration: 500ms
Scale: 1 → 1.05 (hold)
Opacity: 1 → 0.8
Shows: Context menu
```

---

### Modal Animations

**Open Modal (Friend Detail):**
```
Background: fade to rgba(0,0,0,0.5) - 300ms
Modal: slide up from bottom (100%→0) - 400ms, ease-out
Optional: Slight bounce at end (spring animation)
```

**Close Modal:**
```
Modal: slide down to bottom (0→100%) - 300ms, ease-in
Background: fade to transparent - 300ms
Total duration: 300ms
```

---

### Reaction Add Animation

```
Phase 1: Pop (100ms)
  - Scale: 1 → 1.2
  - Timing: ease-out

Phase 2: Settle (100ms)
  - Scale: 1.2 → 1
  - Background: transparent → yellow pill
  - Border: appears (2px black)
  - Timing: ease-in

Phase 3: Count Update (150ms)
  - Old count: slide up & fade out
  - New count: slide up from below & fade in
  - Timing: ease-out
```

---

### Pull to Refresh Animation

```
Phase 1: Pull (continuous)
  - Spinner rotates continuously
  - Opacity increases as user pulls
  - Elastic resistance feeling

Phase 2: Loading (variable)
  - Spinner at full opacity
  - Yellow color (#FFD700)
  - 360° rotation every 1000ms

Phase 3: Complete (300ms)
  - Spinner fades out
  - New content slides in from top
  - Subtle bounce effect
```

---

### Scroll Behavior

```
Stories Bar:
  - Horizontal scroll only
  - Smooth momentum scrolling
  - Snap to items: NO (continuous scroll)
  - Show scroll indicator: NO (hidden)

Feed:
  - Vertical scroll only
  - Momentum scrolling
  - Pull-to-refresh enabled at top
  - Infinite scroll: TBD (future)
```

---

## 📊 Error States

### Failed to Load Stories

```
┌────────────────────────────────────┐
│ ⚠️ Couldn't load friend activity  │
│ [Tap to retry]                     │
└────────────────────────────────────┘
```

### Failed to Load Feed

```
┌────────────────────────────────────┐
│         😕                         │
│    Something went wrong            │
│                                    │
│    [Retry]  [Go Back]              │
└────────────────────────────────────┘
```

### No Internet Connection

```
┌────────────────────────────────────┐
│         📡                         │
│    No Internet Connection          │
│                                    │
│    Please check your connection    │
│    and try again                   │
│                                    │
│    [Retry]                         │
└────────────────────────────────────┘
```

---

## 🎯 Edge Cases to Design For

### 1. Empty States

**No Friends:**
```
┌────────────────────────────────────┐
│ 👥 No friends yet!                 │
│                                    │
│ Add friends to see their music     │
│ activity here                      │
│                                    │
│ [Find Friends]                     │
└────────────────────────────────────┘
```

**No Feed Content:**
```
┌────────────────────────────────────┐
│ 🌟 Nothing new right now           │
│                                    │
│ Check back later for updates!      │
│                                    │
│ Or [Create a Post]                 │
└────────────────────────────────────┘
```

---

### 2. Long Text Handling

**Long Track Names:**
```
Track: "This Is A Very Long Track Name That..."
        ↑ Truncate with ellipsis, max 2 lines
```

**Long Captions:**
```
Caption: "This is a really long caption that goes on..."
         ↑ Show first 2 lines, "[Read more]" link
```

**Long Usernames:**
```
@verylongusername...
  ↑ Truncate with ellipsis, max width: 150px
```

---

### 3. Slow Network

```
┌────────────────────────────────────┐
│ [Skeleton Card]                    │ ← Placeholder
│ ┌────────────────────────────┐     │
│ │ ████░░░░░░░░░░░░░░░░░░░░   │     │ ← Grey shimmer
│ │ ░░░░████░░░░░░░░░░░░░░     │     │   animation
│ │ ░░░░░░░░████░░░░░░░        │     │
│ └────────────────────────────┘     │
└────────────────────────────────────┘
```

---

### 4. Very Fast Updates

**Real-time Listening Updates:**
- Friend starts listening → Avatar gets yellow border instantly
- Friend stops listening → Yellow fades out over 500ms
- Smooth transitions, no jarring changes

---

## 🎮 Gesture Support

### Supported Gestures

1. **Tap** - Primary interaction
2. **Scroll** - Navigate content
3. **Pull-to-Refresh** - Reload data
4. **Swipe Down** - Close modal (optional)
5. **Long Press** - Context menu (future)

### NOT Supported (for now)

- Pinch to zoom
- Swipe to delete
- Multi-finger gestures
- 3D touch

---

## 📱 Responsive Behavior

### iPhone SE (Small Screen)

```
- Window margin: 12px (reduced from 16px)
- Card padding: 12px (reduced from 16px)
- Album art: 70px (reduced from 80px)
- Font sizes: -1px across board
```

### iPhone 14 Pro Max (Large Screen)

```
- Window margin: 20px (increased from 16px)
- Max content width: 600px (centered)
- Font sizes: standard
- More whitespace
```

### iPad (Tablet)

```
- Window margin: 32px
- Max content width: 700px (centered)
- 2-column grid for cards (optional)
- Larger tap targets
```

---

## 🎯 Accessibility Considerations

### Screen Reader Support

**Story Avatar:**
```
Label: "[Username], [Listening to Track Name by Artist] OR [Last active X minutes ago]"
Hint: "Double tap to view listening activity"
```

**Reaction Button:**
```
Label: "[Emoji Type] reaction, [Count] reactions"
State: "Selected" OR "Not selected"
Hint: "Double tap to add reaction"
```

**Play Button:**
```
Label: "Play [Track Name] by [Artist]"
Hint: "Double tap to play 30 second preview"
```

---

### Visual Accessibility

- **Minimum text size:** 11px (captions)
- **Primary text size:** 14px+ (body)
- **Minimum tap target:** 44x44px
- **Color contrast:** WCAG AA compliant
- **Focus indicators:** Yellow outline (3px)

---

### Motion Accessibility

**Respect `prefers-reduced-motion`:**
- Disable pop animations
- Use simple fades instead of slides
- Reduce animation duration by 50%
- No auto-playing content

---

## ✅ Mockup Checklist for Designer

For each mockup, ensure you show:

- [ ] Default state (how it first appears)
- [ ] Hover state (if applicable - web/desktop)
- [ ] Pressed/Active state
- [ ] Loading state (spinner or skeleton)
- [ ] Success state (after action completes)
- [ ] Error state (if action fails)
- [ ] Empty state (no content)
- [ ] Long text handling (truncation, wrapping)
- [ ] Animations (show key frames or motion arrows)
- [ ] Tap targets clearly defined (44px minimum)

---

## 🚀 Priority for Mockups

**Must Have (P0):**
1. ✅ Full explore page with stories + feed
2. ✅ SOTD card (all states)
3. ✅ Story avatar (default vs active)
4. ✅ Reaction bar (default vs active)
5. ✅ Button states (default, pressed, disabled)

**Should Have (P1):**
6. Season card
7. Trending card
8. Friend detail modal
9. Loading states
10. Empty states

**Nice to Have (P2):**
11. Breaking out card
12. Game highlight card
13. Error states
14. Animation key frames
15. Responsive variations

---

**Questions?** Please reach out if any user flow is unclear or you need clarification on expected behavior!

---

*Remember: Users should feel joy discovering music through this interface. Every interaction should feel playful, smooth, and rewarding! 🎵✨*

