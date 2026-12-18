#!/bin/bash
set -eu
cd "$(dirname "$0")"
: "${SDK:?SDK folder containing extracted build tools, platform and ecj.jar}"
: "${KEYSTORE:?path to a private signing keystore}"
: "${STOREPASS:?keystore password}"
tools=$SDK/android-15
lib=$SDK/android-35/android.jar
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out/classes"
"$tools/aapt2" compile --dir res -o "$out/res.zip"
"$tools/aapt2" link -I "$lib" --manifest AndroidManifest.xml --java "$out" -o "$out/base.apk" "$out/res.zip"
java -jar "$SDK/ecj.jar" -8 -proc:none -bootclasspath "$lib:$tools/core-lambda-stubs.jar" -d "$out/classes" "$out/app/dayframe/widgets/R.java" *.java
"$tools/d8" --min-api 31 --lib "$lib" --output "$out" "$out"/classes/app/dayframe/widgets/*.class
(cd "$out"; python3 -m zipfile -h >/dev/null; python3 -c 'import zipfile;zipfile.ZipFile("base.apk","a").write("classes.dex")')
"$tools/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-pass env:STOREPASS --out "$SDK/DayframeWidgets.apk" "$out/aligned.apk"
"$tools/apksigner" verify --verbose "$SDK/DayframeWidgets.apk"
