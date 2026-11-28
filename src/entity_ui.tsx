import { EntityHostFrame } from "entity/native_host";
import { StyleTokenColorOr } from "kryon/drawing_props";
import { Rectangle } from "kryon/geometry";
import * as NativeModal from "kryon/modal";
import { Session } from "kryon/session";
import * as TextField from "kryon/text_field";
import { Box } from "kryon/tsx/box";
import { ResolvedModal } from "kryon/tsx/modal";

export interface EntityProfileResult {
    ok: boolean;
    connection: boolean;
    dismissed: boolean;
}

// Entity owns its account pages. Arcade owns the surrounding profile modal;
// native entity_host.zi persists and applies the returned navigation actions.
export function EntityProfileScreen(
    session: Session,
    viewport: Rectangle,
    key: s32,
    modifiers: s32,
    input: TextField.Input,
    connection_label: string,
    has_connection: boolean
): EntityProfileResult {
    <Box session={session} props={{
        key: u64(49010), bounds: viewport,
        fill: StyleTokenColorOr("canvas", { r: 239n, g: 246n, b: 244n, a: 255n })
    }} />;
    let width: float32 = viewport.width - 32.0;
    let height: float32 = viewport.height - 32.0;
    if (width > 560.0) { width = 560.0; }
    if (height > 720.0) { height = 720.0; }
    let ok = true;
    const modal = ResolvedModal({
        session: session,
        props: {
            key: u64(49000), id: s32(49000), title: "Profile",
            width: s32(width), height: s32(height), scale: 1.0,
            has_left_action: has_connection, left_label: connection_label,
            has_right_action: true, right_label: "Back"
        },
        children: (view: NativeModal.ModalFrameResult): void => {
            ok = EntityHostFrame(session, view.layout.content, key, modifiers, input, true);
        }
    });
    return {
        ok: ok,
        connection: modal.left_clicked && has_connection,
        dismissed: modal.dismissed || modal.right_clicked
    };
}
