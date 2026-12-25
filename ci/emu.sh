#!/bin/bash
# Проверка на эмуляторе: старая версия -> запуск -> урок -> напоминание -> обновление из приложения
D=$1; mkdir -p shots; PK=nl.mikem.murart
shot(){ adb exec-out screencap -p > shots/$D-$1.png; }
dump(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > /tmp/u.xml; }
tap(){ for i in 1 2 3 4 5 6; do dump; P=$(python3 - "$1" <<'P'
import re,sys
s=open('/tmp/u.xml',encoding='utf-8',errors='ignore').read()
for m in re.finditer(r'<node [^>]*>',s):
    n=m.group(0); t=re.search(r'text="([^"]*)"',n).group(1) or re.search(r'content-desc="([^"]*)"',n).group(1)
    if re.fullmatch(sys.argv[1],t.strip(),re.I):
        a=list(map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n).group(1)))); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
P
); [ -n "$P" ] && { echo "нажал: $1 @ $P"; adb shell input tap $P; sleep 2; return 0; }; sleep 2; done; echo "НЕ НАШЁЛ: $1"; return 1; }
ver(){ adb shell dumpsys package $PK | grep -m1 versionName | tr -d ' \r'; }
adb install -r old.apk; echo "стоит $(ver)"
adb shell appops set $PK REQUEST_INSTALL_PACKAGES allow
adb logcat -c
if [ $D = tv ]; then adb shell monkey -p $PK -c android.intent.category.LEANBACK_LAUNCHER 1 >/dev/null; else adb shell am start -W -n $PK/.MainActivity >/dev/null; fi
sleep 15; shot 1-home
if [ $D = tv ]; then
  adb shell input keyevent 23; sleep 4; shot 2-lesson; adb shell input keyevent 23; sleep 3; shot 3-detail
  adb shell input keyevent 4; sleep 2; adb shell input keyevent 19; sleep 1; for i in 1 2 3 4; do adb shell input keyevent 22; sleep 0.6; done; adb shell input keyevent 23; sleep 2; shot 4-more
  adb shell input keyevent 20; sleep 1; shot 5-focus
  adb shell input keyevent 23; sleep 25; shot 6-ask; dump; grep -o 'text="[^"]*"' /tmp/u.xml | sort -u | head
  tap 'Update|Install|Обновить|Установить' || { adb shell input keyevent 22; adb shell input keyevent 23; }
  sleep 20; shot 8-after; echo "после обновления $(ver)"
else
  tap 'Войти в картину'; sleep 2; shot 2-lesson; tap 'На что смотреть'; sleep 2; shot 3-detail; adb shell input keyevent 4; sleep 2
  tap 'Ещё.*'; shot 4-more; tap 'Включить'; sleep 2; shot 5-remind; tap 'Allow|Разрешить'; sleep 2
  echo "будильник: $(adb shell dumpsys alarm | grep -c "$PK")"
  adb shell am broadcast -a tick -n $PK/.Remind >/dev/null; sleep 3; echo "уведомлений: $(adb shell dumpsys notification --noredact | grep -c "pkg=$PK")"
  adb shell cmd statusbar expand-notifications; sleep 2; shot 6-note; adb shell cmd statusbar collapse; sleep 2
tap 'Обновить' || { tap 'Проверить'; sleep 6; tap 'Обновить'; }
sleep 25; shot 7-ask
tap 'Update|Install|Обновить|Установить'; sleep 20; shot 8-after; echo "после обновления $(ver)"
fi
adb shell am start -n $PK/.MainActivity >/dev/null; sleep 10; shot 9-again
# игра вдвоём: настоящий сервер на устройстве, два «телефона» через nc
tap 'Игры'; tap 'Вдвоём.*'; sleep 4; shot 10-lobby; dump
AD=$(grep -oE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+:[0-9]{4}' /tmp/u.xml | head -1); PIN=$(grep -oE '="([^"]*код[^"0-9]*)?[0-9]{4} *"' /tmp/u.xml | head -1 | grep -oE '[0-9]{4}'); echo "адрес $AD код $PIN"
req(){ printf '%b' "$1" > /tmp/r; adb push /tmp/r /data/local/tmp/r >/dev/null 2>&1; adb shell "nc -w 6 ${AD%:*} ${AD#*:} < /data/local/tmp/r" | tr -d '\r'; }
say(){ req "POST /api/in?id=$1&k=$PIN HTTP/1.1\r\nContent-Length: $(printf %s "$2" | wc -c)\r\n\r\n$2" | head -1; }
req "GET / HTTP/1.1\r\n\r\n" | grep -E 'HTTP|title' | head -2
say aaaaaaaa1111 '{"t":"hi","n":"Бася"}'; say bbbbbbbb2222 '{"t":"hi","n":"Женечка"}'; sleep 1; shot 11-ready
say aaaaaaaa1111 '{"t":"next","s":1}'; sleep 1; say bbbbbbbb2222 '{"t":"next","s":2}'; sleep 3; shot 12-ask
req "GET /api/state?id=aaaaaaaa1111&k=$PIN&v=0 HTTP/1.1\r\n\r\n" | tail -1 | cut -c1-300; echo
adb logcat -d | grep -E "AndroidRuntime|chromium.*(ERROR|Uncaught)|FATAL" | grep -iE "murart|console|FATAL|Uncaught" | head -20
adb shell pidof $PK && echo "работает"
