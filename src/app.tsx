// Android: Kryon's canonical host (kryon/android_run) draws this TSX Frame.
// The collection comes from the APK's assets; saves and game resources live
// in the app's private files folder. The desktop and Windows hosts call the
// same Frame through App.CallDraw after their own frame begins.
import * as App from "kryon/app";
import { Rectangle } from "kryon/geometry";
import { Session } from "kryon/session";
import { ArcadeBegin, ArcadeFrameKey } from "arcade_start";
import { CollectionCollect, CollectionFrame } from "collection_host";
import { CollectionUnavailableScreen } from "collection_ui";

export function Frame(frame: App.Frame): void {
    const session: Session = { slot: frame.slot, epoch: frame.epoch };
    const viewport: Rectangle = frame.viewport;
    if (!ArcadeBegin()) {
        CollectionUnavailableScreen(session, viewport);
        return;
    }
    const key: s32 = ArcadeFrameKey(session);
    if (!CollectionFrame(session, viewport, key, s32(0))) {
        CollectionUnavailableScreen(session, viewport);
        return;
    }
    CollectionCollect();
}

export function main(): s32 {
    return App.Run({ title: "Arcade" }, Frame);
}
