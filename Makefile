SDK := $(abspath ../../ziran)
ZIRAN := $(SDK)/ziran

.PHONY: native setup link check image games android web windows test test-packages test-vm test-web test-android

PRIVATE := env -u DISPLAY -u WAYLAND_DISPLAY -u XAUTHORITY -u DBUS_SESSION_BUS_ADDRESS \
	HARMONY_DESKTOP_RECOVERY=0 xvfb-run -a -n 440 -s '-screen 0 1280x960x24'

native image games android web windows link:
	python3 scripts/build.py $@

setup:
	$(ZIRAN) install
	$(MAKE) link
	$(MAKE) games

check:
	python3 scripts/build.py games
	$(ZIRAN) check main.lua
	python3 tests/chess_locale_test.py

test-packages:
	$(PRIVATE) python3 tests/packages_test.py

test: test-packages
	$(PRIVATE) python3 tests/console_home_ui_test.py

test-vm:
	$(PRIVATE) python3 tests/console_home_ui_test.py --vm

test-web:
	env -u DISPLAY -u WAYLAND_DISPLAY node tests/web_console_test.mjs

test-android:
	python3 tests/android_package_test.py
