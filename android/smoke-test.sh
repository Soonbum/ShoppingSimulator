#!/usr/bin/env bash
# 에뮬레이터에 APK를 설치하고 실행해서, 게임이 뜨는지 확인하고 화면을 찍어 둡니다.
set -euo pipefail
APK=$1; PKG=com.soonbum.shoppingsimulator; mkdir -p smoke
sudo chmod 666 /dev/kvm || true
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
SDK=$ANDROID_HOME; BIN=$SDK/cmdline-tools/latest/bin; IMG="system-images;android-34;google_apis;x86_64"
set +o pipefail; yes | "$BIN/sdkmanager" --install emulator platform-tools "$IMG" >/dev/null; set -o pipefail
echo no | "$BIN/avdmanager" create avd -n t -k "$IMG" -d pixel_6 --force
"$SDK/emulator/emulator" -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 >smoke/emulator.log 2>&1 &
ADB=$SDK/platform-tools/adb
trap 'echo "--- 실패: 에뮬레이터 상태"; ls -l /dev/kvm; "$ADB" devices; tail -40 smoke/emulator.log' ERR
# 화면에 원하는 글자가 나타날 때까지 기다리고, 그 글자의 가운데 위치를 X Y 에 넣습니다.
expect() {
  for _ in $(seq 1 15); do
    "$ADB" shell 'rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml' >/dev/null 2>&1 || true
    UI=$("$ADB" shell cat /sdcard/u.xml 2>/dev/null | tr '>' '\n' || true)
    B=$(grep -F "$1" <<<"$UI" | tail -1 | grep -oE 'bounds="[^"]+"' | grep -oE '[0-9]+' | tr '\n' ' ' || true)
    if [ -n "$B" ]; then read -r x0 y0 x1 y1 <<<"$B"; X=$(((x0 + x1) / 2)); Y=$(((y0 + y1) / 2)); echo "확인: '$1' ($X, $Y)"; "$ADB" exec-out screencap -p > "smoke/$2.png"; return 0; fi
    sleep 4
  done
  echo "화면에 '$1' 이 없습니다. 보이는 글자:"; grep -oE '(text|content-desc)="[^"]+"' <<<"$UI" | tr '\n' ' '; "$ADB" exec-out screencap -p > "smoke/fail.png"; "$ADB" logcat -d -s ShoppingSim | tail -20; return 1
}
timeout 400 "$ADB" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
sleep 15; "$ADB" shell settings put secure immersive_mode_confirmations confirmed
"$ADB" install -r "$APK"; "$ADB" logcat -c
"$ADB" shell am start -W -n $PKG/.MainActivity
expect "시작하기" 1-start; "$ADB" shell input tap $X $Y
expect "장바구니" 2-play; "$ADB" shell input keyevent BACK
expect "나갈까요" 3-back
expect "나가기" 3-back; "$ADB" shell input tap $X $Y
expect "마트 캐셔" 4-again
"$ADB" logcat -d -s ShoppingSim AndroidRuntime chromium > smoke/log.txt; grep ShoppingSim smoke/log.txt || true
"$ADB" shell pidof $PKG
! grep -E "FATAL|ERROR (Uncaught|THREE)" smoke/log.txt
"$ADB" emu kill || true
