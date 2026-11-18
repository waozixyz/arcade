# The dependency owns the SDL2/Cairo SDK. All paths come from locked packages.
WIN_CC := x86_64-w64-mingw32-gcc
WIN_AR := x86_64-w64-mingw32-ar
WIN_BUILD := $(CURDIR)/build/windows
WIN_FLAGS := --target-os windows --target-cpu x64 --define _WIN32 --define PLATFORM_DESKTOP --define SHOVEY_STANDALONE --define __x86_64__
WIN_SYSTEM := -lgdi32 -lwinmm -luser32 -lshell32 -lole32 -lcomdlg32 -lcomctl32 -luuid -lws2_32 -liphlpapi -lcrypt32 -lsecur32 -lbcrypt -ladvapi32 -lz -lm -lpthread

.PHONY: windows-sdk windows-deps windows-player
windows-sdk:
	mkdir -p '$(WIN_BUILD)'
	$(ZIRAN) pkg artifact kryon:renderer-desktop-windows --platform windows-x86_64-mingw --locked > '$(WIN_BUILD)/renderer.path'
	python3 '$(ZIRAN_ROOT)/scripts/ziran_artifacts.py' metadata "$$(cat '$(WIN_BUILD)/renderer.path')" renderer.json > '$(WIN_BUILD)/renderer.json'
	@set -eu; descriptor=$$(cat '$(WIN_BUILD)/renderer.path'); \
	resolve() { python3 '$(ZIRAN_ROOT)/scripts/ziran_artifacts.py' output "$$descriptor" "$$1" | jq -er .; }; \
	tar -xf "$$(resolve "$$(jq -er .runtime_archive '$(WIN_BUILD)/renderer.json')")" -C build; \
	cp "$$(resolve "$$(jq -er .resources.font '$(WIN_BUILD)/renderer.json')")" build/kryon-font.ttf; \
	cp "$$(resolve "$$(jq -er .resources.font_license '$(WIN_BUILD)/renderer.json')")" build/LICENSE-Liberation; \
	cp build/kryon-font.ttf build/LICENSE-Liberation build/bin/; \
	: > '$(WIN_BUILD)/renderer.rsp'; \
	jq -er '.archives[]' '$(WIN_BUILD)/renderer.json' | while IFS= read -r archive; do printf '"%s"\n' "$$(resolve "$$archive")"; done >> '$(WIN_BUILD)/renderer.rsp'; \
	jq -r '.link_flags[]' '$(WIN_BUILD)/renderer.json' >> '$(WIN_BUILD)/renderer.rsp'

windows-deps:
	mkdir -p '$(WIN_BUILD)'
	$(MAKE) -C '$(ZIRAN_ROOT)' BOOTSTRAP=1 BUILD_DIR='$(WIN_BUILD)/runtime' CC=$(WIN_CC) AR=$(WIN_AR) OBJCOPY=x86_64-w64-mingw32-objcopy CFLAGS=-O2 '$(WIN_BUILD)/runtime/libziran.a'
	printf '%s\n' 'set(CMAKE_SYSTEM_NAME Windows)' 'set(CMAKE_SYSTEM_PROCESSOR x86_64)' 'set(CMAKE_AR $(WIN_AR))' 'set(CMAKE_RANLIB x86_64-w64-mingw32-ranlib)' 'set(CMAKE_FIND_ROOT_PATH /usr/x86_64-w64-mingw32)' 'set(CMAKE_FIND_ROOT_PATH_MODE_PROGRAM NEVER)' 'set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)' 'set(CMAKE_FIND_ROOT_PATH_MODE_INCLUDE ONLY)' 'set(CMAKE_C_COMPILER $(WIN_CC))' 'set(CMAKE_RC_COMPILER x86_64-w64-mingw32-windres)' > '$(WIN_BUILD)/mingw.cmake'
	cmake --fresh -S "$$($(ZIRAN) pkg path curl --locked)" -B '$(WIN_BUILD)/curl' -DCMAKE_TOOLCHAIN_FILE='$(WIN_BUILD)/mingw.cmake' \
		-DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DBUILD_STATIC_LIBS=ON -DBUILD_CURL_EXE=OFF -DCURL_STATICLIB=ON \
		-DCURL_USE_SCHANNEL=ON -DCURL_USE_OPENSSL=OFF -DCURL_USE_LIBPSL=OFF -DCURL_USE_LIBSSH2=OFF -DCURL_USE_GSSAPI=OFF \
		-DUSE_NGHTTP2=OFF -DUSE_LIBIDN2=OFF -DCURL_ZSTD=OFF -DCURL_BROTLI=OFF -DCURL_DISABLE_LDAP=ON -DCURL_DISABLE_LDAPS=ON \
		-DCURL_DISABLE_SMB=ON -DENABLE_CURL_MANUAL=OFF -DBUILD_EXAMPLES=OFF -DBUILD_LIBCURL_DOCS=OFF -DBUILD_MISC_DOCS=OFF -DBUILD_TESTING=OFF
	cmake --build '$(WIN_BUILD)/curl' --target libcurl_static -j2
	cmake --fresh -S "$$($(ZIRAN) pkg path liboqs --locked)" -B '$(WIN_BUILD)/oqs' -DCMAKE_TOOLCHAIN_FILE='$(WIN_BUILD)/mingw.cmake' \
		-DCMAKE_BUILD_TYPE=MinSizeRel -DBUILD_SHARED_LIBS=OFF -DOQS_BUILD_ONLY_LIB=ON -DOQS_USE_OPENSSL=OFF \
		-DOQS_DIST_BUILD=OFF -DOQS_OPT_TARGET=generic '-DOQS_MINIMAL_BUILD=SIG_ml_dsa_44;KEM_ml_kem_768'
	cmake --build '$(WIN_BUILD)/oqs' --target oqs -j2

windows-player: windows-sdk windows-deps
	rm -rf '$(WIN_BUILD)/c'
	$(ZIRAN) build $(PROJECT) --target=c $(WIN_FLAGS) --entry windows:main -o '$(WIN_BUILD)/c' src/windows.zi
	convert "$$($(ZIRAN) pkg path shovey --locked)/assets/branding/shovey-icon.png" -define icon:auto-resize=256,128,64,48,32,16 '$(WIN_BUILD)/shovey.ico'
	printf '%s\n' '1 ICON "$(WIN_BUILD)/shovey.ico"' > '$(WIN_BUILD)/shovey.rc'
	x86_64-w64-mingw32-windres -O coff -o '$(WIN_BUILD)/shovey-resource.o' '$(WIN_BUILD)/shovey.rc'
	mkdir -p build/bin/assets/hud
	cp assets/hud/profile.webp build/bin/assets/hud/
	cp "$$($(ZIRAN) pkg path apps --locked)/assets/hud/dew.webp" build/bin/assets/hud/
	@set -eu; \
	find '$(WIN_BUILD)/c' -type d -printf '-iquote "%p"\n' > '$(WIN_BUILD)/sources.rsp'; \
	find '$(WIN_BUILD)/c' -name '*.c' -printf '"%p"\n' >> '$(WIN_BUILD)/sources.rsp'; \
	mono=$$($(ZIRAN) pkg path monocypher --locked); \
	$(WIN_CC) -std=c11 -O2 -ffunction-sections -fdata-sections -I'$(ZIRAN_ROOT)/include' -I"$$mono/src" \
		@'$(WIN_BUILD)/sources.rsp' "$$mono/src/monocypher.c" "$$mono/src/optional/monocypher-ed25519.c" \
		'$(WIN_BUILD)/runtime/libziran.a' '$(WIN_BUILD)/oqs/lib/liboqs.a' '$(WIN_BUILD)/curl/lib/libcurl.a' \
		'$(WIN_BUILD)/shovey-resource.o' @'$(WIN_BUILD)/renderer.rsp' -Wl,--gc-sections -static-libgcc -mwindows $(WIN_SYSTEM) -o build/bin/shovey.new.exe; \
	x86_64-w64-mingw32-strip build/bin/shovey.new.exe; \
	mv -f build/bin/shovey.new.exe build/bin/shovey.exe

# Keep Cairo's DLL directory beside the executable, and fontconfig data one
# level above it, as specified by the renderer artifact.
.PHONY: windows-download
windows-download: windows-player collection build/entity.zx
	rm -rf build/windows/download/Shovey
	mkdir -p build/windows/download/Shovey/bin build/downloads
	cp -a build/bin/. build/windows/download/Shovey/bin/
	cp -a build/etc build/share build/windows/download/Shovey/
	cp build/shovey.zx build/windows/download/Shovey/bin/arcade.zx
	cp build/shovey.json build/windows/download/Shovey/bin/arcade.json
	cp build/entity.zx build/kryon-font.ttf build/LICENSE-Liberation build/windows/download/Shovey/bin/
	@set -eu; output="$(CURDIR)/build/downloads/shovey-v$$(jq -er .version build/shovey.json)-windows-x86_64.zip"; \
	rm -f "$$output.new.zip"; \
	(cd build/windows/download && zip -qr "$$output.new.zip" Shovey); \
	mv -f "$$output.new.zip" "$$output"
