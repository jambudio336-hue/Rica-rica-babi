#!/usr/bin/env bash
set -e
echo "[1/4] sync web -> android"
npx cap sync android
echo "[2/4] assemble release"
cd android && ./gradlew assembleRelease
cd ..
echo "[3/4] hasil:"
find android/app/build/outputs -name "*.apk" -exec ls -lh {} \;
echo "[4/4] selesai. Tanda-tangani APK sebelum distribusi."
