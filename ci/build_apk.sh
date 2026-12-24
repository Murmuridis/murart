#!/bin/bash
# Сборка без Gradle: apt install aapt zipalign apksigner dalvik-exchange libandroid-23-java
set -e
cd "$(dirname "$0")/.."
VN=$(cat VERSION); IFS=. read -r a b c <<<"$VN"; VC=$((a*10000+b*100+c)); J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build; mkdir -p build/gen build/cls
aapt package -f -m -J build/gen -M app/AndroidManifest.xml -S app/res -I $J
javac -nowarn -source 8 -target 8 -bootclasspath $J -encoding UTF-8 -d build/cls $(find app/src build/gen -name '*.java') 2>&1 | grep -v -E 'warning|JAVA_TOOL|^Note' || true
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/cls 2>&1 | grep -v JAVA_TOOL || true
aapt package -f -M app/AndroidManifest.xml -S app/res -A app/assets -I $J --min-sdk-version 24 --target-sdk-version 34 --version-code $VC --version-name $VN -0 jpg -0 woff2 -F build/u.apk
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 build/u.apk build/a.apk
apksigner sign --ks ci/debug.keystore --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out build/MurArt.apk build/a.apk
apksigner verify --print-certs build/MurArt.apk | grep -E 'SHA-256|DOES NOT' ; ls -la build/MurArt.apk
cp build/MurArt.apk build/murart.apk
printf '{"code":%s,"name":"%s","sha256":"%s"}\n' $VC $VN $(sha256sum build/murart.apk | cut -d' ' -f1) > build/version.json; cat build/version.json
