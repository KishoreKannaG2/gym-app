# Gym Tracker

Gym Tracker is a desktop fitness tracking app built with React, Vite, TypeScript, Zustand, and Tauri. It supports workout creation, exercise tracking, gym-day calendar tracking, workout history, progress charts, and settings.

The app is packaged as a native desktop application for macOS, Windows, and Linux. It is not currently a web-only deployment.

## Requirements

- Node.js 20 or newer
- npm
- Rust and Cargo
- Platform-specific Tauri build prerequisites

Install the Rust toolchain from https://rustup.rs/ if `rustc` or `cargo` is unavailable.

For Linux builds, install Tauri's GTK/WebKit build dependencies. On Ubuntu/Debian:

```bash
sudo apt-get update
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev \
  librsvg2-dev \
  libayatana-appindicator3-dev
```

See the official Tauri prerequisites at https://v2.tauri.app/start/prerequisites/.

## Install and run

```bash
cd gym-app
npm ci
npm run tauri:dev
```

The first Rust build may take several minutes.

## Frontend-only development

```bash
npm run dev
```

This starts Vite at `http://localhost:1420`. Frontend-only development does not exercise Tauri plugins or native desktop behavior.

## Build an installer locally

Build on the operating system that you want to target:

```bash
npm ci
npm run tauri:build
```

Tauri creates platform-specific bundles under:

```text
src-tauri/target/release/bundle/
```

Typical output:

- macOS: `.dmg` and `.app`
- Windows: `.msi` and `.exe`
- Linux: `.deb`, `.rpm`, and `.AppImage`

The current Tauri configuration has `"targets": "all"`, so it requests every bundle target supported by the host operating system.

## Deploy all three platforms

A single machine cannot reliably produce all macOS, Windows, and Linux installers. Use GitHub Actions with native runners, or build on one native machine for each operating system.

The recommended release flow:

1. Commit the app to a dedicated GitHub repository.
2. Create a GitHub Actions workflow that runs on `macos-latest`, `windows-latest`, and `ubuntu-latest`.
3. On each runner, run `npm ci` and `npm run tauri:build`.
4. Upload the generated bundles as workflow artifacts.
5. Create a GitHub Release and attach the macOS, Windows, and Linux bundles.

Create a release by pushing a version tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The release workflow should be triggered by:

```yaml
on:
  push:
    tags:
      - "v*"
```

The workflow must have:

```yaml
permissions:
  contents: write
```

Use `actions/upload-artifact` for each platform's generated bundles, then use `softprops/action-gh-release` or `gh release create` in a release job to publish them to GitHub Releases.

No GitHub Actions workflow is currently included in this repository. Add one under `.github/workflows/` before using tag-based releases.

## Signing and notarization

The current macOS configuration uses:

```json
"signingIdentity": "-"
```

This is ad-hoc signing. It may allow local development builds, but public macOS distribution should use an Apple Developer ID certificate and Apple notarization.

For public macOS distribution:

- Enroll in the Apple Developer Program.
- Create a Developer ID Application certificate.
- Configure Apple signing and notarization credentials in GitHub Actions secrets.
- Update the Tauri/macOS signing configuration.

Without notarization, macOS users may receive Gatekeeper warnings or be blocked from opening the app.

Windows installers should also be Authenticode-signed for public distribution. Without a Windows code-signing certificate, SmartScreen may warn that the installer is unrecognized.

## Data storage

Gym Tracker uses Tauri's store plugin and stores app data in `gym-data.json`. The Tauri configuration scopes filesystem access to app data and user configuration locations.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
