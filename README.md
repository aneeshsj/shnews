# ShNews — Simple, Private RSS Reader

A simple, private, open-source RSS reader for Android and modern web browsers. Built with zero accounts, zero telemetry, local on-device IndexedDB storage, enforced full-article publishing, and automatic 5-day cache retention with star bookmark protection.

---

## 🌟 Key Features

1. **Clean Reset Default State**:
   - Launches in a pure reset state with zero pre-seeded subscriptions, zero articles, and default local preferences.
   - Complete removal of hardcoded discover lists; full control rests with the user.

2. **Feed Management & Auto-Discovery**:
   - Add any RSS 2.0 or Atom feed URL with automatic protocol normalization (`https://`).
   - Auto-discovers RSS/Atom feed links directly from website URLs and HTML `<link>` tags.
   - Multi-tier proxy fallbacks (local server proxy, direct fetch, and CORS proxies) ensure feeds load smoothly in web and offline WebView modes.
   - Bulk import and export via standard OPML 2.0.
   - Rename and delete feeds with intuitive on-card management.

3. **Enforced Full Article Publishing & Native Typography**:
   - **Enforced Full Article by Default**: Wherever possible, ShNews publishes the complete article text and all associated images by default rather than truncated feed summaries.
   - **Load Full Article Button**: Replaces separate "reload images" buttons by fetching complete article text, body markup, and all embedded images directly from the original source webpage in a single unified action.
   - Preserves headings, structured paragraphs, blockquotes, lists, code blocks, and figures in clean, readable typography formatted in **Playpen Sans**.
   - Horizontal swipe gesture navigation: swipe left for next article, swipe right for previous article.
   - Three reading text scaling options: Small, Medium, Large.

4. **Clean Sidebar Navigation (No Bottom Bar)**:
   - Bottom navigation bar has been removed to maximize reading space and respect device borders.
   - All navigation—**All Articles**, **Starred**, **Sources (+ Add / Manage)**, and **Settings**—is cleanly organized in the slide-out navigation drawer.

5. **Automatic 5-Day Cleanup & Star Protection**:
   - Automatically cleans read articles older than 5 days to keep device storage lean.
   - **Unread articles are never touched.**
   - **Starred articles are permanently preserved and protected** from cleanup routines.
   - Quick star toggle sits right above the article title.

6. **Cross-Platform Mobile-First Design**:
   - Built to respect Android and modern mobile device borders: status bar notch, camera punch-hole, left/right margins, and bottom gesture navigation pill using CSS `env(safe-area-inset-*)`.
   - Official ShNews icon bundled for the APK launcher and web favicon.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Run the Test Suite
The app comes with an automated test suite executing all positive and negative test scenarios:
```bash
npm test
```

Test coverage includes:
- **Suite 1**: Default Reset State & Clean Initial State (No Discover, Pure User Collection).
- **Suite 2**: RSS 2.0 parsing (positive, leading whitespace/BOM, undeclared entity recovery, and negative invalid XML rejection).
- **Suite 3**: Atom 1.0 parsing (positive entry extraction, negative missing-field fallbacks).
- **Suite 4**: HTML sanitization, text stripping, and relative date formatting.
- **Suite 5**: OPML 2.0 import and export parsing.
- **Suite 6**: Feed URL normalization and HTML `<link rel="alternate">` auto-discovery.
- **Suite 7**: 5-Day retention policy (positive read cleanup, negative star protection, unread preservation).
- **Suite 8**: ContentBlock typography parsing and fallback handling.
- **Suite 9**: Enforced Full Article Publishing & Load Full Article unified flow.

---

## 📱 Building the Android APK

1. Build the Vite production bundle and sync assets into the Android assets directory:
   ```bash
   npm run build:android
   ```
2. Open the `/android` directory in Android Studio or compile via Gradle:
   ```bash
   cd android && ./gradlew assembleRelease
   ```
   The generated APK will use the customized ShNews launcher icon with vector foreground and `#2F6FDE` squircle background.

---

## 🔒 Privacy & License

- **Zero Data Collection**: No user accounts, tracking cookies, or analytics.
- **Open Source**: Licensed under the GNU General Public License v3.0 (GPLv3).
