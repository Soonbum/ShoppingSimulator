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
# 지금 화면에 보이는 글자를 뽑습니다.
words() { "$ADB" shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true; "$ADB" shell cat /sdcard/u.xml | grep -oE '(text|content-desc)="[^"]+"' | cut -d'"' -f2 | tr '\n' '|'; echo; }
timeout 400 "$ADB" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
sleep 15; "$ADB" install -r "$APK"; "$ADB" logcat -c
"$ADB" shell am start -W -n $PKG/.MainActivity; sleep 60
echo "[시작 화면] $(words)"; "$ADB" exec-out screencap -p > smoke/1-start.png
"$ADB" shell input tap 540 2210; sleep 25; echo "[게임 화면] $(words)"; "$ADB" exec-out screencap -p > smoke/2-play.png
"$ADB" shell input keyevent BACK; sleep 6; echo "[뒤로 가기] $(words)"; "$ADB" exec-out screencap -p > smoke/3-back.png
"$ADB" logcat -d -s ShoppingSim AndroidRuntime chromium > smoke/log.txt; head -c 4000 smoke/log.txt
"$ADB" shell pidof $PKG
! grep -E "FATAL|ERROR (Uncaught|THREE)" smoke/log.txt
"$ADB" emu kill || true
