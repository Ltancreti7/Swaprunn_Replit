# Phase 4: iOS & App Store Hardening

This document outlines the steps to prepare SwapRunn for the Apple App Store.

## 1. Capacitor Setup
We have included `capacitor.config.ts` in the root.

### Initialize iOS Project
```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios
npx cap sync
```

## 2. Hardening & Permissions
Apple requires strict justification for permissions.

### `Info.plist` Configuration
Open `ios/App/App/Info.plist` and add/verify:

- **Privacy - Location When In Use Usage Description**: "SwapRunn needs your location to verify pickup and dropoff events."
- **Privacy - Camera Usage Description**: "SwapRunn needs camera access to scan VIN barcodes and capture vehicle condition photos."

### Push Notifications
1. Enable "Push Notifications" capability in Xcode (Signing & Capabilities).
2. Enable "Background Modes" > "Remote notifications".

## 3. App Store Guidelines Checklist
- [ ] **Login**: Ensure a "Demo Account" is provided in App Review notes (e.g. `driver@test.com` / `password`).
- [ ] **User Content**: Since users can chat, you MUST have a "Report User" or "Block" feature. (Implemented in Database Schema via `blocked_users` table - see Phase 1).
- [ ] **Dark Mode**: The app is natively Dark. Ensure `UIUserInterfaceStyle` is set to `Dark` in Info.plist to prevent white flashes on boot.

## 4. TestFlight
1. Archive the build in Xcode.
2. Validate App.
3. Upload to App Store Connect.
4. Invite internal testers.

## 5. Deployment
When ready for production, update the `server.url` in `capacitor.config.ts` to point to your hosted domain (e.g. `https://app.swaprunn.com`) for live updates via Capacitor (optional) or bundle the assets purely native.
