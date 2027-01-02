#!/bin/sh
set -euo pipefail

# Xcode Cloud runs this script from AppUser/ios/ci_scripts
cd "${CI_PRIMARY_REPOSITORY_PATH}/AppUser"

# Ensure Homebrew binaries (node, pod) are on PATH
export HOMEBREW_NO_AUTO_UPDATE=1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

# Install Node.js if not available on the runner
if ! command -v node >/dev/null 2>&1; then
  brew install node@20
  export PATH="$(brew --prefix node@20)/bin:$PATH"
fi

# Install CocoaPods if not available on the runner
if ! command -v pod >/dev/null 2>&1; then
  brew install cocoapods
fi

# Install JS dependencies (respects AppUser/.npmrc)
npm ci

# Ensure Xcode script phases can find node during Archive
echo "export NODE_BINARY=$(command -v node)" > ios/.xcode.env.local

# Install iOS CocoaPods (generates Pods-Racoonn.release.xcconfig, etc.)
cd ios
pod install
