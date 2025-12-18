# Development Build Guide

## Why You Need a Development Build for Deep Links

### The Problem with Expo Go

**Expo Go** (the standard development environment) has limitations:
- ❌ **Cannot use custom URL schemes** like `spotify-social://`
- ❌ Only supports `exp://` or `exps://` schemes
- ❌ Cannot test OAuth flows that redirect to your custom scheme
- ❌ Limited native module support

### Why Deep Links Need a Development Build

Our Spotify OAuth flow works like this:

1. User clicks "Connect with Spotify" → Opens browser
2. User authorizes on Spotify → Spotify redirects to backend
3. Backend processes tokens → Redirects to `spotify-social://auth/spotify/callback?token=...`
4. **OS needs to recognize `spotify-social://` and open YOUR app**

**This only works with a development build** because:
- The custom scheme must be compiled into the native iOS/Android app
- Expo Go doesn't have your custom scheme registered with the OS
- Without it, the OS doesn't know which app to open when it sees `spotify-social://`

---

## Prerequisites

Before creating a development build, ensure you have:

- ✅ Node.js 18.20.0+ (check: `node --version`)
- ✅ Expo account (sign up at expo.dev)
- ✅ EAS CLI installed globally: `npm install -g eas-cli`
- ✅ Logged into EAS: `eas login`

**For iOS Simulator builds:**
- ✅ macOS with Xcode installed
- ✅ No Apple Developer account needed (simulator builds are free!)

**For iOS Device builds:**
- ✅ Paid Apple Developer account ($99/year)

---

## Step-by-Step: Creating a Development Build

### 1. Install expo-dev-client

This package enables development builds:

```bash
cd app
npx expo install expo-dev-client
```

### 2. Configure Deep Link Scheme

Ensure your `app/app.json` has the custom scheme:

```json
{
  "expo": {
    "scheme": "spotify-social",
    "plugins": ["expo-secure-store"]
  }
}
```

### 3. Create eas.json Configuration

Create `app/eas.json`:

```json
{
  "cli": {
    "version": ">= 13.2.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {}
  },
  "submit": {
    "production": {}
  }
}
```

**Key settings:**
- `developmentClient: true` - Enables expo-dev-client
- `distribution: "internal"` - For testing (not App Store)
- `ios.simulator: true` - Build for simulator (no Apple Developer account needed)

### 4. Build on EAS

From the `app` directory:

```bash
cd app
eas build --platform ios --profile development
```

**What happens:**
1. Code is compressed and uploaded to EAS servers
2. EAS provisions a macOS build machine
3. iOS project is generated with your custom scheme
4. Dependencies are installed (including CocoaPods)
5. Xcode compiles the native app (~5-15 minutes)
6. Build artifact (`.app` file) is uploaded

**Build Status:** Monitor at https://expo.dev/accounts/YOUR_USERNAME/projects/app/builds

### 5. Install the Build

Once the build completes, you'll get a download link and QR code.

**Option A: Automatic Install (Recommended)**
```bash
eas build:run --profile development --platform ios --latest
```

**Option B: Manual Install**
1. Open the build URL in your browser
2. Download the `.app` file
3. Drag it onto the iOS Simulator window

### 6. Start the Development Server

```bash
cd app
npx expo start --dev-client
```

**Important:** Use `--dev-client` flag, NOT just `npx expo start`!

### 7. Open the App

In the simulator, tap the "Spotify Social" app icon. It will connect to your development server and you can now test deep links!

---

## Common Issues & Solutions

### Issue 1: Build Fails with "Cannot find module 'react-native-worklets'"

**Error:**
```
Error: Cannot find module 'react-native-worklets/package.json'
```

**Cause:** `react-native-reanimated@4.x` requires `react-native-worklets` but it's not installed.

**Solution:**
```bash
cd app
npx expo install react-native-worklets
eas build --platform ios --profile development
```

### Issue 2: "CocoaPods not found"

**Error:**
```
Failed to install CocoaPods CLI
```

**Cause:** CocoaPods not installed (only for local builds).

**Solution:**
```bash
sudo gem install cocoapods
```

### Issue 3: Multiple eas.json Files

**Symptom:** Different `eas.json` in root and `/app`

**Solution:** Keep only `/app/eas.json` (delete the root one):
```bash
rm /path/to/project/eas.json  # Delete root one
```

**Why:** EAS looks for `eas.json` in the same directory as `app.json`. In a monorepo, each package should have its own config.

### Issue 4: Deep Link Redirects Back to Connect Screen

**Symptom:** After Spotify OAuth, app returns to "Connect with Spotify" instead of main screen.

**Cause:** Auth state not shared globally between components.

**Solution:** Use Zustand for global auth state instead of local `useState`. See commit history for the fix in `useAuth.ts`.

### Issue 5: Build Queue Takes Forever

**Symptom:** "Waiting in Free tier queue" for 10+ minutes.

**Solutions:**
- Be patient - free tier can be slow
- Upgrade to paid EAS plan for priority queue
- Build locally instead (see below)

---

## Local Builds (Alternative to EAS)

If EAS builds are too slow or failing, build locally:

### Prerequisites
- Xcode installed on macOS
- CocoaPods installed: `sudo gem install cocoapods`

### Build Locally
```bash
cd app
npx expo run:ios
```

**What it does:**
1. Runs `expo prebuild` to generate native iOS project
2. Installs CocoaPods dependencies
3. Builds with Xcode
4. Launches in simulator automatically

**Pros:**
- ✅ Faster iteration (no upload/queue time)
- ✅ Better debugging with Xcode

**Cons:**
- ❌ Requires local Xcode setup
- ❌ Can't build for devices without Apple Developer account

---

## Testing Deep Links

### 1. Start Backend
```bash
cd backend
pnpm dev
```

### 2. Start Development Server
```bash
cd app
npx expo start --dev-client
```

### 3. Test Spotify OAuth
1. Open app on simulator
2. Tap "Connect with Spotify"
3. Authorize in browser
4. **Should redirect back to app automatically!**

### 4. Manual Deep Link Testing

You can test deep links manually with:

```bash
npx uri-scheme open spotify-social://auth/spotify/callback?token=test --ios
```

This simulates a deep link without going through Spotify.

---

## Key Differences: Expo Go vs Development Build

| Feature | Expo Go | Development Build |
|---------|---------|-------------------|
| **Custom URL Schemes** | ❌ No | ✅ Yes |
| **OAuth Redirects** | ❌ Limited | ✅ Full support |
| **Native Modules** | ❌ Preset only | ✅ Any module |
| **Setup Time** | ⚡ Instant | 🕐 ~15 min first build |
| **Build Required** | ❌ No | ✅ Yes (per native change) |
| **Deep Link Format** | `exp://` only | Custom schemes |

---

## When to Rebuild

You need to create a **new development build** when you:

- ✅ Change `app.json` config (scheme, permissions, etc.)
- ✅ Add/remove native modules (`npm install` with native deps)
- ✅ Update `expo-dev-client` or Expo SDK version
- ✅ Change iOS/Android native code

You **DON'T** need to rebuild for:
- ❌ JavaScript/TypeScript code changes
- ❌ UI/styling changes
- ❌ API endpoint changes
- ❌ Environment variable changes (non-native)

---

## Quick Reference

### Build Commands

```bash
# Build for iOS Simulator
eas build --platform ios --profile development

# Build for iOS Device
eas build --platform ios --profile development --device

# Build for Android
eas build --platform android --profile development

# Install latest build
eas build:run --profile development --platform ios --latest

# Check build status
eas build:list --profile development --platform ios
```

### Development Commands

```bash
# Start dev server (with development build)
npx expo start --dev-client

# Start dev server (clear cache)
npx expo start --dev-client --clear

# Local build and run
npx expo run:ios
```

### Troubleshooting Commands

```bash
# Check node version
node --version

# Check EAS login status
eas whoami

# Clear Expo cache
npx expo start --clear

# Reinstall dependencies
rm -rf node_modules && pnpm install

# Check simulator status
xcrun simctl list devices
```

---

## Summary

**Why we needed this:**
- Custom deep links (`spotify-social://`) require native compilation
- Expo Go doesn't support custom URL schemes
- Development builds compile your custom scheme into the native app
- This allows the OS to recognize and open your app when Spotify redirects

**What we built:**
- iOS Simulator development build with `expo-dev-client`
- Compiled with custom scheme `spotify-social://`
- Deployed via EAS Build (cloud build service)
- Installed on iOS Simulator for testing

**Result:**
- ✅ Spotify OAuth flow works end-to-end
- ✅ Browser redirects to backend
- ✅ Backend redirects to `spotify-social://auth/spotify/callback?token=...`
- ✅ iOS opens our app automatically
- ✅ App processes token and navigates to main screen

---

## Additional Resources

- [Expo Development Builds Docs](https://docs.expo.dev/develop/development-builds/create-a-build/)
- [Expo Deep Linking Guide](https://docs.expo.dev/linking/into-your-app/)
- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [Troubleshooting EAS Builds](https://docs.expo.dev/build-reference/troubleshooting/)

---

**Last Updated:** December 2024
**Build Status:** ✅ Working (Build #02932b65)
