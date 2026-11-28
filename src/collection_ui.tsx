// Typed UI composition for the collection host's own screens. Native
// state, effects and routing remain in collection_host.zi; every widget,
// prop and pressed answer below is authored here, as the shared Apps
// controller composes its screens in src/*_ui.tsx.
import { ButtonEmphasis, ButtonTone } from "kryon/control_props";
import { Color } from "kryon/drawing_props";
import * as NativeImage from "kryon/image";
import { AppConnectionNotice } from "apps/tsx/connection";
import { AppGameHud } from "apps/tsx/game_hud";
import { AppsLabel } from "apps/words";
import {
    COLLECTION_UPDATES_DOWNLOAD,
    COLLECTION_UPDATES_DEFER,
    COLLECTION_UPDATES_UNDECIDED
} from "collection_updates";
import { Rectangle } from "kryon/geometry";
import * as NativeText from "kryon/text";
import { Session } from "kryon/session";
import { Box } from "kryon/tsx/box";
import { Button } from "kryon/tsx/button";
import { Image } from "kryon/tsx/image";
import { LoadingIndicator } from "kryon/tsx/loading_indicator";
import { Text } from "kryon/tsx/text";

export function CollectionToolbar(
    session: Session,
    bounds: Rectangle,
    dew: string,
    locale: string,
    profile_image: string,
    dew_image: string
): s32 {
    const width: float32 = 144.0 + 10.0 * float32(dew.count);
    return AppGameHud(session, {
        key: u64(49200),
        bounds: {
            x: bounds.x + bounds.width - width - 12.0,
            y: bounds.y + 12.0,
            width: width,
            height: 56.0
        },
        dew_text: dew,
        profile_label: AppsLabel(locale, "profile"),
        dew_label: "Dew",
        profile_image: profile_image,
        dew_image: dew_image
    });
}

export function CollectionConnectionNotice(
    session: Session,
    bounds: Rectangle,
    locale: string,
    origin: string
): s32 {
    return AppConnectionNotice(session, bounds, locale, origin, u64(49500));
}

// Use the title's real cover and logo while its collection opens.
export function CollectionShoveyStartup(
    session: Session,
    bounds: Rectangle,
    art: string,
    logo: string
): void {
    <Image session={session} props={{
        key: u64(48000), asset_path: art, alt_text: "Shovey", bounds: bounds,
        fit: NativeImage.ImageFit.ImageFitCover, smooth: true
    }} />;
    let width: float32 = bounds.height > bounds.width ? bounds.width * 0.88 : bounds.height * 0.95;
    if (width > 760.0) { width = 760.0; }
    if (logo !== "") {
        <Image session={session} props={{
            key: u64(48001), asset_path: logo, alt_text: "Shovey",
            bounds: {
                x: bounds.x + (bounds.width - width) / 2.0,
                y: bounds.y + bounds.height * 0.05,
                width: width, height: width * 0.36
            },
            fit: NativeImage.ImageFit.ImageFitContain, smooth: true
        }} />;
    }
}

// The opaque strip above a guest's own navigation, so its translucent
// surfaces never blend with the game below.
export function CollectionTopBar(
    session: Session,
    bounds: Rectangle,
    height: float32,
    fill: Color
): void {
    <Box
        session={session}
        props={{
            key: u64(49190),
            bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: height },
            fill: fill
        }}
    />;
}

// A newly opened game stays covered until its pictures composed. The host
// owns the two-frame cover state; this only paints the opaque pause.
export function CollectionLoadingCover(
    session: Session,
    bounds: Rectangle,
    fill: Color,
    now: float64
): void {
    <Box session={session} props={{ key: u64(49400), bounds: bounds, fill: fill }} />;
    <Button
        session={session}
        props={{ key: u64(49401), id: 49401n, bounds: bounds, invisible: true }}
    />;
    <LoadingIndicator
        session={session}
        props={{ key: u64(49402), bounds: bounds, now: now, scale: 1.5 }}
    />;
}

// Asked once over the covers, before a game opens; nothing behind it takes
// input until it is answered. Returns 0, 1 (Not now) or 2 (Download); the
// native host persists the answer through CollectionUpdatesSet.
export function CollectionUpdatesQuestion(session: Session, bounds: Rectangle): s32 {
    const question = "Download new levels when they come out?";
    <Box
        session={session}
        props={{ key: u64(49300), bounds: bounds, fill: { r: 0n, g: 0n, b: 0n, a: 160n } }}
    />;
    <Button
        session={session}
        props={{ key: u64(49301), id: 49301n, label: question, bounds: bounds, invisible: true }}
    />;
    let width = bounds.width - 24.0 < 480.0 ? bounds.width - 24.0 : 480.0;
    let height: float32 = 200.0;
    let x = bounds.x + (bounds.width - width) / 2.0;
    let y = bounds.y + (bounds.height - height) / 2.0;
    <Box
        session={session}
        props={{
            key: u64(49302),
            bounds: { x: x, y: y, width: width, height: height },
            fill: { r: 59n, g: 64n, b: 63n, a: 255n },
            border: { r: 93n, g: 98n, b: 97n, a: 255n },
            radius: 18.0
        }}
    />;
    <Text
        session={session}
        props={{
            key: u64(49303),
            text: question,
            size: 20n,
            wrap: NativeText.Wrap.TextWrapAuto,
            bounds: { x: x + 16.0, y: y + 16.0, width: width - 32.0, height: 60.0 }
        }}
    />;
    <Text
        session={session}
        props={{
            key: u64(49304),
            text: "You can change this anytime in a game's Help.",
            size: 14n,
            wrap: NativeText.Wrap.TextWrapAuto,
            bounds: { x: x + 16.0, y: y + 80.0, width: width - 32.0, height: 44.0 }
        }}
    />;
    let button_width = (width - 48.0 - 12.0) / 2.0;
    if (
        (
            <Button
                session={session}
                props={{
                    key: u64(49305),
                    id: 49305n,
                    label: "Not now",
                    bounds: { x: x + 24.0, y: y + 136.0, width: button_width, height: 44.0 },
                    tone: ButtonTone.ButtonToneNeutral,
                    emphasis: ButtonEmphasis.ButtonEmphasisSoft
                }}
            />
        )
    ) {
        return COLLECTION_UPDATES_DEFER;
    }
    if (
        (
            <Button
                session={session}
                props={{
                    key: u64(49306),
                    id: 49306n,
                    label: "Download",
                    bounds: {
                        x: x + 36.0 + button_width,
                        y: y + 136.0,
                        width: button_width,
                        height: 44.0
                    },
                    tone: ButtonTone.ButtonToneAccent
                }}
            />
        )
    ) {
        return COLLECTION_UPDATES_DOWNLOAD;
    }
    return COLLECTION_UPDATES_UNDECIDED;
}

// The ordinary non-console host bar's title. Apps composes Back and Profile
// beside it; the guest paints only below the strip.
export function CollectionTitleBar(session: Session, bounds: Rectangle, title: string): void {
    <Box
        session={session}
        props={{
            key: u64(6),
            bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: 56.0 },
            fill: { r: 128n, g: 140n, b: 136n, a: 40n }
        }}
    />;
    <Text
        session={session}
        props={{
            key: u64(8),
            text: title,
            size: 20n,
            bounds: {
                x: bounds.x + 150.0,
                y: bounds.y + 12.0,
                width: bounds.width - 166.0,
                height: 36.0
            }
        }}
    />;
}

// A newer signed library applies after its background fetch; while it runs
// the screen names what is loading and offers staying offline. Returns
// whether the answer was pressed; collection_host.zi remembers the choice.
export function CollectionNodeStartScreen(
    session: Session,
    bounds: Rectangle,
    loading: string,
    offline: string
): boolean {
    <Box
        session={session}
        props={{ key: u64(49510), bounds: bounds, fill: { r: 17n, g: 18n, b: 35n, a: 255n } }}
    />;
    <Text
        session={session}
        props={{
            key: u64(49511),
            text: loading,
            size: 20n,
            bounds: {
                x: bounds.x + 24.0,
                y: bounds.y + bounds.height / 2.0,
                width: bounds.width - 48.0,
                height: 64.0
            }
        }}
    />;
    return (
        <Button
            session={session}
            props={{
                key: u64(49512),
                id: 49512n,
                label: offline,
                bounds: {
                    x: bounds.x + 24.0,
                    y: bounds.y + bounds.height / 2.0 + 72.0,
                    width: bounds.width - 48.0,
                    height: 44.0
                },
                tone: ButtonTone.ButtonToneNeutral,
                emphasis: ButtonEmphasis.ButtonEmphasisSoft
            }}
        />
    );
}

// Arcade's desktop startup screen: the library opens while this shows. The
// caller holds the covers palette; standalone Shovey uses the cover and
// logo composed by CollectionShoveyStartup above.
export function CollectionStartupLoading(session: Session, bounds: Rectangle, now: float64): void {
    <Box
        session={session}
        props={{ key: u64(48000), bounds: bounds, fill: { r: 17n, g: 18n, b: 35n, a: 255n } }}
    />;
    <LoadingIndicator
        session={session}
        props={{ key: u64(48001), bounds: bounds, now: now }}
    />;
}

// Shown when startup could not open the collection at all: the bundle or
// the shared Apps controller failed to load. The cover stays opaque, so no
// half-opened library can show through, and the message names the fix.
export function CollectionUnavailableScreen(session: Session, bounds: Rectangle): void {
    <Box
        session={session}
        props={{ key: u64(49600), bounds: bounds, fill: { r: 17n, g: 18n, b: 35n, a: 255n } }}
    />;
    <Text
        session={session}
        props={{
            key: u64(49601),
            text: "Arcade could not load. Close the app and try again.",
            size: 20n,
            wrap: NativeText.Wrap.TextWrapAuto,
            bounds: {
                x: bounds.x + 24.0,
                y: bounds.y + bounds.height / 2.0 - 32.0,
                width: bounds.width - 48.0,
                height: 64.0
            }
        }}
    />;
}
