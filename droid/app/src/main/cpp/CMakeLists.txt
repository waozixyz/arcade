cmake_minimum_required(VERSION 3.22)
project(Arcade C)

get_filename_component(REPO_ROOT "${CMAKE_CURRENT_LIST_DIR}/../../../../.." ABSOLUTE)
if(NOT DEFINED KRYON_DIR OR NOT DEFINED ZIRAN_DIR OR NOT DEFINED WEBP_DIR OR NOT DEFINED AVIF_DIR OR NOT DEFINED AOM_DIR)
    message(FATAL_ERROR
        "kryon build --profile android passes -DKRYON_DIR, -DZIRAN_DIR and "
        "-DWEBP_DIR, -DAVIF_DIR and -DAOM_DIR; a manual gradle run passes them as -P properties")
endif()
get_filename_component(KRYON_DIR "${KRYON_DIR}" ABSOLUTE BASE_DIR "${REPO_ROOT}")
get_filename_component(ZIRAN_DIR "${ZIRAN_DIR}" ABSOLUTE BASE_DIR "${REPO_ROOT}")
get_filename_component(WEBP_DIR "${WEBP_DIR}" ABSOLUTE BASE_DIR "${REPO_ROOT}")
get_filename_component(AVIF_DIR "${AVIF_DIR}" ABSOLUTE BASE_DIR "${REPO_ROOT}")
get_filename_component(AOM_DIR "${AOM_DIR}" ABSOLUTE BASE_DIR "${REPO_ROOT}")
include("${KRYON_DIR}/cmake/KryonAndroid.cmake")

find_program(HOST_PYTHON NAMES python3 REQUIRED)

set(ZIRAN_BIN "${ZIRAN_DIR}/build/bin/ziran")
set(ZI2C_BIN "${ZIRAN_DIR}/build/bin/zi2c")
if(NOT EXISTS "${ZIRAN_BIN}" OR NOT EXISTS "${ZI2C_BIN}")
    message(FATAL_ERROR
        "The pinned Ziran toolchain in ${ZIRAN_DIR} is not built; "
        "run kryon build --profile android, which builds it first")
endif()

set(APP_ZIRAN_DEFINES --define ANDROID_BUILD)
if(SHOVEY_STANDALONE)
    list(APPEND APP_ZIRAN_DEFINES --define SHOVEY_STANDALONE)
endif()
# The app's edition (build.gradle app.edition): Google Play or F-Droid.
if(APP_EDITION STREQUAL "gplay")
    list(APPEND APP_ZIRAN_DEFINES --define GOOGLE_PLAY)
elseif(APP_EDITION STREQUAL "fdroid")
    list(APPEND APP_ZIRAN_DEFINES --define FDROID)
endif()
if(NOT DEFINED APP_CODEGEN)
    set(APP_CODEGEN c99)
endif()
if(ANDROID_ABI STREQUAL "arm64-v8a")
    set(APP_ZIRAN_ARCH __aarch64__)
elseif(ANDROID_ABI STREQUAL "armeabi-v7a")
    set(APP_ZIRAN_ARCH __arm__)
elseif(ANDROID_ABI STREQUAL "x86_64")
    set(APP_ZIRAN_ARCH __x86_64__)
elseif(ANDROID_ABI STREQUAL "x86")
    set(APP_ZIRAN_ARCH __i386__)
else()
    message(FATAL_ERROR "Unsupported Android ABI: ${ANDROID_ABI}")
endif()
list(APPEND APP_ZIRAN_DEFINES --define ${APP_ZIRAN_ARCH})

set(APP_ZIRAN_IR_DIR "${CMAKE_BINARY_DIR}/ziran/ir")
set(APP_ZIRAN_GEN_DIR "${CMAKE_BINARY_DIR}/ziran/generated")
set(APP_ZIRAN_MANIFEST "${CMAKE_BINARY_DIR}/ziran/generated-sources.cmake")
file(GLOB_RECURSE APP_ZIRAN_SOURCES CONFIGURE_DEPENDS
    "${REPO_ROOT}/src/*.zi" "${REPO_ROOT}/src/*.tsx")
file(GLOB_RECURSE APP_LIBRARY_ZIRAN_SOURCES CONFIGURE_DEPENDS
    "${KRYON_DIR}/src/ui/*.zi" "${KRYON_DIR}/src/backend/*.zi"
    "${KRYON_DIR}/src/tsx/*.tsx"
    "${ZIRAN_DIR}/std/*.zi")
execute_process(COMMAND "${HOST_PYTHON}"
    "${KRYON_DIR}/scripts/generate_android_sources.py"
    --ziran "${ZIRAN_BIN}" --zi2c "${ZI2C_BIN}"
    --root "${REPO_ROOT}" --kryon "${KRYON_DIR}"
    --ir "${APP_ZIRAN_IR_DIR}" --output "${APP_ZIRAN_GEN_DIR}"
    --manifest "${APP_ZIRAN_MANIFEST}" ${APP_ZIRAN_DEFINES}
    --codegen "${APP_CODEGEN}"
    WORKING_DIRECTORY "${REPO_ROOT}" COMMAND_ERROR_IS_FATAL ANY)
include("${APP_ZIRAN_MANIFEST}")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS
    ${APP_ZIRAN_SOURCES} ${APP_LIBRARY_ZIRAN_SOURCES}
    "${REPO_ROOT}/ziran.toml" "${REPO_ROOT}/ziran.lock")

set(APP_BUNDLE_RUNTIME_DIR "${CMAKE_BINARY_DIR}/bundle-runtime")
execute_process(COMMAND "${HOST_PYTHON}"
    "${KRYON_DIR}/scripts/build_android_runtime.py"
    --source "${ZIRAN_DIR}" --output "${APP_BUNDLE_RUNTIME_DIR}"
    --cc "${CMAKE_C_COMPILER} --target=${CMAKE_C_COMPILER_TARGET} --sysroot=${CMAKE_SYSROOT}"
    --ar "${CMAKE_AR}" --objcopy "${CMAKE_OBJCOPY}"
    "--flags=-O2 -fPIC"
    COMMAND_ERROR_IS_FATAL ANY)

kryon_android_codecs("${WEBP_DIR}" "${AVIF_DIR}" "${AOM_DIR}")

# Entity uses the same native account cryptography as the flagship Inbe host.
set(LIBOQS_DIR "$ENV{LIBOQS_DIR}" CACHE PATH "Locked liboqs source")
set(MONOCYPHER_DIR "$ENV{MONOCYPHER_DIR}" CACHE PATH "Locked Monocypher source")
set(ENTITY_LOCK_FLAGS --locked)
if(EXISTS "${REPO_ROOT}/ziran.local.toml")
    set(ENTITY_LOCK_FLAGS)
endif()
if(NOT LIBOQS_DIR)
    execute_process(COMMAND "${REPO_ROOT}/scripts/ziran.sh" pkg path liboqs ${ENTITY_LOCK_FLAGS}
        WORKING_DIRECTORY "${REPO_ROOT}" OUTPUT_VARIABLE LIBOQS_DIR OUTPUT_STRIP_TRAILING_WHITESPACE COMMAND_ERROR_IS_FATAL ANY)
endif()
if(NOT MONOCYPHER_DIR)
    execute_process(COMMAND "${REPO_ROOT}/scripts/ziran.sh" pkg path monocypher ${ENTITY_LOCK_FLAGS}
        WORKING_DIRECTORY "${REPO_ROOT}" OUTPUT_VARIABLE MONOCYPHER_DIR OUTPUT_STRIP_TRAILING_WHITESPACE COMMAND_ERROR_IS_FATAL ANY)
endif()
set(OQS_BUILD_ONLY_LIB ON CACHE BOOL "" FORCE)
set(OQS_USE_OPENSSL OFF CACHE BOOL "" FORCE)
set(OQS_MINIMAL_BUILD "SIG_ml_dsa_44;KEM_ml_kem_768" CACHE STRING "" FORCE)
set(OQS_DIST_BUILD OFF CACHE BOOL "" FORCE)
set(OQS_OPT_TARGET generic CACHE STRING "" FORCE)
foreach(feature ADX AES AVX AVX2 AVX512 AVX512BW AVX512DQ AVX512F BMI1 BMI2 FMA PCLMULQDQ POPCNT SSE SSE2 SSE3 VPCLMULQDQ)
    set(OQS_USE_${feature}_INSTRUCTIONS OFF CACHE BOOL "" FORCE)
endforeach()
add_subdirectory("${LIBOQS_DIR}" "${CMAKE_BINARY_DIR}/entity-oqs")
# Entity's device keys sign with Monocypher's standard Ed25519.
add_library(main SHARED ${APP_ZIRAN_GENERATED_SOURCES} "${MONOCYPHER_DIR}/src/monocypher.c"
    "${MONOCYPHER_DIR}/src/optional/monocypher-ed25519.c")
target_link_libraries(main PRIVATE oqs kryon_android_codecs)
kryon_android_app(main)
kryon_android_host(main ${APP_ZIRAN_GENERATED_SOURCES})
# Keep independently built APKs identical after their debug symbols are stripped.
target_link_options(main PRIVATE -Wl,--build-id=none)

target_include_directories(main PRIVATE "${ZIRAN_DIR}/include" "${MONOCYPHER_DIR}/src")
# Generated module names such as math.h must not shadow libc's <math.h> in
# native dependencies. Zi imports use quoted includes.
foreach(directory ${APP_ZIRAN_INCLUDE_DIRS})
    target_compile_options(main PRIVATE "-iquote${directory}")
endforeach()

target_link_libraries(main PRIVATE z "${APP_BUNDLE_RUNTIME_DIR}/libziran.a")
