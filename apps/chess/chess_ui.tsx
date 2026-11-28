// Chess's maintained screen: board, computer, study and friends.
// State, engine, notation and persistence remain native in chess_model.zi.
import * as Chess from "chess_model";
import * as Engine from "engine";
import * as Game from "game";
import * as Notation from "notation";
import * as Importer from "import";
import { AppMessage } from "apps/node_types";
import * as Node from "apps/node_types";
import { Rectangle } from "kryon/geometry";
import { Color } from "kryon/drawing_props";
import { ButtonTone, ButtonEmphasis } from "kryon/control_props";
import { TextAlign } from "kryon/text_align";
import * as NativeText from "kryon/text";
import * as NativeImage from "kryon/image";
import * as NativeScroll from "kryon/scroll";
import * as NativeTextArea from "kryon/text_area";
import { Vec } from "std/vec";
import { Text } from "kryon/tsx/text";
import { Button } from "kryon/tsx/button";
import { Box } from "kryon/tsx/box";
import { Image } from "kryon/tsx/image";
import { Press } from "kryon/tsx/press";
import { Scroll } from "kryon/tsx/scroll";
import { TextArea } from "kryon/tsx/text_area";

function Bounds(x: s32, y: s32, width: s32, height: s32): Rectangle {
    return nativeInit<Rectangle>({x: float32(x), y: float32(y), width: float32(width), height: float32(height)});
}

function Line(key: u64, x: s32, y: s32, width: s32, height: s32, text: string, center: boolean): void {
    (<Text session={Chess.frame.session} props={{
        key: key,
        bounds: Bounds(x, y, width, height),
        text: text,
        size: Chess.frame.font,
        wrap: NativeText.Wrap.TextWrapAuto,
        align: ((center ? TextAlign.TextAlignCenter : TextAlign.TextAlignStart)),
        vertical_align: TextAlign.TextAlignCenter
    }} />);
}

function Label(key: u64, x: s32, y: s32, width: s32, height: s32, text: string): void {
    (<Text session={Chess.frame.session} props={{
        key: key,
        bounds: Bounds(x, y, width, height),
        text: text,
        size: Chess.frame.font,
        wrap: NativeText.Wrap.TextWrapEllipsis,
        vertical_align: TextAlign.TextAlignCenter
    }} />);
}

function ChoiceButton(id: s32, x: s32, y: s32, width: s32, height: s32, label: string, chosen: boolean): boolean {
    return (<Button session={Chess.frame.session} props={{
        id: id,
        bounds: Bounds(x, y, width, height),
        label: label,
        selected: chosen,
        fit_content: true,
        tone: ((chosen ? ButtonTone.ButtonToneAccent : ButtonTone.ButtonToneNeutral)),
        emphasis: ButtonEmphasis.ButtonEmphasisSoft
    }} />);
}

function ActionButton(id: s32, x: s32, y: s32, width: s32, height: s32, label: string, disabled: boolean): boolean {
    return (<Button session={Chess.frame.session} props={{
        id: id,
        bounds: Bounds(x, y, width, height),
        label: label,
        disabled: disabled,
        fit_content: true,
        emphasis: ButtonEmphasis.ButtonEmphasisSoft
    }} />);
}

// The node host supplies the same editing input as its native text fields.
function AreaInput(focus: boolean, selectAll: boolean, copy: boolean, paste: boolean): NativeTextArea.Input {
    let field = Chess.ChessFieldInput();
    let key = Chess.AppKeyHost();
    return nativeInit<NativeTextArea.Input>({
        text: field.text, paste_text: field.paste_text,
        composition_event: field.composition_event,
        left: field.left, right: field.right,
        up: key === 265n, down: key === 264n,
        home: field.home, end: field.end,
        page_up: key === 266n, page_down: key === 267n,
        shift: field.shift, backspace: field.backspace,
        delete_forward: field.delete_forward,
        select_all: field.select_all || selectAll,
        copy: field.copy || copy, cut: field.cut, paste: field.paste || paste,
        enter: field.commit, escape: field.escape,
        focus: field.focus || focus, blur: field.blur,
        now_seconds: Chess.frame.now
    });
}

function ColumnWidth(): s32 {
    let width = Chess.frame.width - Chess.Scale(16n) * 2n;
    let limit = Chess.Scale(560n);
    return (width > limit ? limit : width);
}

function ColumnLeft(): s32 {
    return (Chess.frame.width - ColumnWidth()) / 2n;
}

// Taps select a piece and destination; dragging and promotion keep their own state.
function BoardInput(left: s32, top: s32, cell: s32, flipped: boolean, player: s32): s32 {
    let press = (<Press session={Chess.frame.session} props={{
        key: u64(8300n),
        id: 8300n,
        bounds: Bounds(left, top, cell * 8n, cell * 8n),
        label: Chess.ChessText("chess_board"),
        now: Chess.frame.now,
        capture: true
    }} />);
    if (press.down && (!Chess.press_down)) {
        nativeSet(nativeRef(Chess.press_down), true);
        nativeSet(nativeRef(Chess.press_moved), false);
        nativeSet(nativeRef(Chess.press_x), press.x);
        nativeSet(nativeRef(Chess.press_y), press.y);
        nativeSet(nativeRef(Chess.press_start), Chess.SquareUnder(press.x, press.y, left, top, cell, flipped));
        let piece = Game.BoardPieceAt(Chess.press_start);
        if (Chess.press_start >= 0n && piece !== Engine.CHESS_EMPTY && Engine.ChessColor(piece) === player && Game.BoardHasMovesFrom(Chess.press_start) && (!(Chess.selected >= 0n && Game.BoardTargets(Chess.selected, Chess.press_start)))) {
            nativeSet(nativeRef(Chess.selected), Chess.press_start);
        }
    }
    if (press.down) {
        let distance_x = press.x - Chess.press_x;
        let distance_y = press.y - Chess.press_y;
        let threshold = float32(cell) * 0.2;
        if (distance_x * distance_x + distance_y * distance_y > threshold * threshold) {
            nativeSet(nativeRef(Chess.press_moved), true);
        }
        nativeSet(nativeRef(Chess.press_x), press.x);
        nativeSet(nativeRef(Chess.press_y), press.y);
    }
    if ((!press.released)) {
        if ((!press.down)) {
            nativeSet(nativeRef(Chess.press_down), false);
        }
        return 0n;
    }
    nativeSet(nativeRef(Chess.press_down), false);
    let end = Chess.SquareUnder(press.x, press.y, left, top, cell, flipped);
    let from = Chess.selected;
    if (from < 0n || end < 0n) {
        if ((!Chess.press_moved)) {
            nativeSet(nativeRef(Chess.selected), (-1n));
        }
        return 0n;
    }
    if (end === from) {
        return 0n;
    }
    if ((!Game.BoardTargets(from, end))) {
        let piece = Game.BoardPieceAt(end);
        if ((!Chess.press_moved) && piece !== Engine.CHESS_EMPTY && Engine.ChessColor(piece) === player && Game.BoardHasMovesFrom(end)) {
            nativeSet(nativeRef(Chess.selected), end);
        } else {
            nativeSet(nativeRef(Chess.selected), (-1n));
        }
        return 0n;
    }
    if (Game.BoardNeedsPromotion(from, end)) {
        nativeSet(nativeRef(Chess.promotion_from), from);
        nativeSet(nativeRef(Chess.promotion_to), end);
        return 0n;
    }
    nativeSet(nativeRef(Chess.selected), (-1n));
    return Game.BoardFindMove(from, end, 0n);
}

// Piece assets, square highlights, coordinates and promotion choices share this board.
function DrawBoard(left: s32, top: s32, size: s32, flipped: boolean, player: s32, interactive: boolean): s32 {
    let cell = size / 8n;
    size = cell * 8n;
    let edge = Chess.Scale(3n);
    (<Box session={Chess.frame.session} props={{
        key: u64(8000n),
        bounds: Bounds(left - edge, top - edge, size + edge * 2n, size + edge * 2n),
        fill: Chess.FRAME_EDGE,
        radius: float32(Chess.Scale(6n))
    }} />);
    let row: s32 = 0n;
    while (row < 8n) {
        let column: s32 = 0n;
        while (column < 8n) {
            let square = Chess.SquareAt(column, row, flipped);
            let x = left + column * cell;
            let y = top + row * cell;
            let index = row * 8n + column;
            let light = (Engine.ChessFile(square) + Engine.ChessRank(square)) % 2n === 1n;
            (<Box session={Chess.frame.session} props={{
                key: u64((8010n + index)),
                bounds: Bounds(x, y, cell, cell),
                fill: (light ? Chess.LIGHT_SQUARE : Chess.DARK_SQUARE)
            }} />);
            if (square === Game.board_last_from || square === Game.board_last_to) {
                (<Box session={Chess.frame.session} props={{
                    key: u64((8080n + index)),
                    bounds: Bounds(x, y, cell, cell),
                    fill: Chess.LAST_MOVE
                }} />);
            }
            if (square === Chess.selected) {
                (<Box session={Chess.frame.session} props={{
                    key: u64((8150n + index)),
                    bounds: Bounds(x, y, cell, cell),
                    fill: Chess.SELECTION
                }} />);
            }
            let suggestion = (Chess.view === Chess.CHESS_VIEW_STUDY ? Chess.study_move : (Chess.view === Chess.CHESS_VIEW_COMPUTER ? Chess.hint_move : 0n));
            if (suggestion !== 0n && (square === Engine.ChessMoveFrom(suggestion) || square === Engine.ChessMoveTo(suggestion))) {
                (<Box session={Chess.frame.session} props={{
                    key: u64((14000n + index)),
                    bounds: Bounds(x, y, cell, cell),
                    fill: nativeInit<Color>({r: 63n, g: 111n, b: 143n, a: 105n})
                }} />);
            }
            if (square === Game.board_check) {
                let inset = cell / 10n;
                (<Box session={Chess.frame.session} props={{
                    key: u64((8220n + index)),
                    bounds: Bounds(x + inset, y + inset, cell - inset * 2n, cell - inset * 2n),
                    fill: Chess.CHECK,
                    radius: float32((cell / 2n))
                }} />);
            }
            column += 1n;
        }
        row += 1n;
    }
    let dragging = Chess.press_down && Chess.press_moved && Chess.selected >= 0n;
    row = 0n;
    while (row < 8n) {
        let column: s32 = 0n;
        while (column < 8n) {
            let square = Chess.SquareAt(column, row, flipped);
            let piece = Game.BoardPieceAt(square);
            let x = left + column * cell;
            let y = top + row * cell;
            let index = row * 8n + column;
            if (piece !== Engine.CHESS_EMPTY && (!(dragging && square === Chess.selected))) {
                (<Image session={Chess.frame.session} props={{
                    key: u64((8400n + index)),
                    asset_path: Chess.PieceAsset(piece),
                    alt_text: Chess.PieceName(piece),
                    bounds: Bounds(x, y, cell, cell),
                    fit: NativeImage.ImageFit.ImageFitContain,
                    smooth: true
                }} />);
            }
            if (Chess.selected >= 0n && Game.BoardTargets(Chess.selected, square)) {
                if (piece === Engine.CHESS_EMPTY) {
                    let dot = cell / 4n;
                    (<Box session={Chess.frame.session} props={{
                        key: u64((8500n + index)),
                        bounds: Bounds(x + (cell - dot) / 2n, y + (cell - dot) / 2n, dot, dot),
                        fill: Chess.TARGET,
                        radius: float32((dot / 2n))
                    }} />);
                } else {
                    (<Box session={Chess.frame.session} props={{
                        key: u64((8500n + index)),
                        bounds: Bounds(x, y, cell, cell),
                        fill: nativeInit<Color>({r: 0n, g: 0n, b: 0n, a: 0n}),
                        border: Chess.TARGET,
                        radius: float32((cell / 2n))
                    }} />);
                }
            }
            if (row === 7n) {
                let label = nativeSlice("abcdefgh", Engine.ChessFile(square), Engine.ChessFile(square) + 1n);
                (<Text session={Chess.frame.session} props={{
                    key: u64((8470n + column)),
                    bounds: Bounds(x + cell - Chess.Scale(13n), y + cell - Chess.Scale(16n), Chess.Scale(12n), Chess.Scale(15n)),
                    text: label,
                    size: Chess.Scale(11n)
                }} />);
            }
            if (column === 0n) {
                let label = nativeSlice("12345678", Engine.ChessRank(square), Engine.ChessRank(square) + 1n);
                (<Text session={Chess.frame.session} props={{
                    key: u64((8480n + row)),
                    bounds: Bounds(x + Chess.Scale(3n), y + Chess.Scale(1n), Chess.Scale(12n), Chess.Scale(15n)),
                    text: label,
                    size: Chess.Scale(11n)
                }} />);
            }
            column += 1n;
        }
        row += 1n;
    }
    let move: s32 = 0n;
    if (interactive && Chess.promotion_from < 0n) {
        move = BoardInput(left, top, cell, flipped, player);
    }
    if (Chess.press_down && Chess.press_moved && Chess.selected >= 0n) {
        let piece = Game.BoardPieceAt(Chess.selected);
        let lifted = cell + cell / 5n;
        (<Image session={Chess.frame.session} props={{
            key: u64(8390n),
            asset_path: Chess.PieceAsset(piece),
            alt_text: Chess.PieceName(piece),
            bounds: nativeInit<Rectangle>({x: Chess.press_x - float32((lifted / 2n)), y: Chess.press_y - float32((lifted / 2n)), width: float32(lifted), height: float32(lifted)}),
            fit: NativeImage.ImageFit.ImageFitContain,
            smooth: true
        }} />);
    }
    if (Chess.promotion_from >= 0n) {
        let kinds: [s32, s32, s32, s32] = [Engine.CHESS_QUEEN, Engine.CHESS_ROOK, Engine.CHESS_BISHOP, Engine.CHESS_KNIGHT];
        let pad = Chess.Scale(8n);
        let panel_width = cell * 4n + pad * 5n;
        let panel_height = cell + pad * 2n;
        let panel_x = left + (size - panel_width) / 2n;
        let panel_y = top + (size - panel_height) / 2n;
        (<Box session={Chess.frame.session} props={{
            key: u64(8600n),
            bounds: Bounds(panel_x, panel_y, panel_width, panel_height),
            fill: nativeInit<Color>({r: 30n, g: 74n, b: 64n, a: 235n}),
            radius: float32(Chess.Scale(10n))
        }} />);
        let index: s32 = 0n;
        while (index < 4n) {
            let piece = player | kinds[index];
            if ((<Button session={Chess.frame.session} props={{
                id: 8610n + index,
                bounds: Bounds(panel_x + pad + index * (cell + pad), panel_y + pad, cell, cell),
                label: Chess.PieceName(piece),
                icon_only: true,
                image: nativeInit<NativeImage.Props>({asset_path: Chess.PieceAsset(piece), alt_text: Chess.PieceName(piece), fit: NativeImage.ImageFit.ImageFitContain, smooth: true}),
                emphasis: ButtonEmphasis.ButtonEmphasisSoft
            }} />)) {
                move = Game.BoardFindMove(Chess.promotion_from, Chess.promotion_to, kinds[index]);
                nativeSet(nativeRef(Chess.promotion_from), (-1n));
                nativeSet(nativeRef(Chess.promotion_to), (-1n));
                nativeSet(nativeRef(Chess.selected), (-1n));
            }
            index += 1n;
        }
    }
    return move;
}

function BoardSize(top: s32, controls: s32): s32 {
    let width = ColumnWidth();
    let height = Chess.frame.height - Chess.frame.bottom - top - controls;
    let size = (width < height ? width : height);
    let limit = Chess.Scale(560n);
    if (size > limit) {
        size = limit;
    }
    if (size < 8n) {
        size = 8n;
    }
    return (size / 8n) * 8n;
}

function DrawSetup(x: s32, y: s32, width: s32): s32 {
    let gap = Chess.Scale(8n);
    let height = Chess.Scale(40n);
    let fourth = (width - gap * 3n) / 4n;
    let levels: [string, string, string, string] = ["chess_level_easy", "chess_level_medium", "chess_level_hard", "chess_level_expert"];
    let index: s32 = 0n;
    while (index < 4n) {
        if (ChoiceButton(8700n + index, x + index * (fourth + gap), y, fourth, height, Chess.ChessText(levels[index]), Chess.setup_level === index)) {
            nativeSet(nativeRef(Chess.setup_level), index);
        }
        index += 1n;
    }
    y += height + gap;
    let half = (width - gap) / 2n;
    if (ChoiceButton(8710n, x, y, half, height, Chess.ChessText("chess_play_white"), Chess.setup_color === Engine.CHESS_WHITE)) {
        nativeSet(nativeRef(Chess.setup_color), Engine.CHESS_WHITE);
    }
    if (ChoiceButton(8711n, x + half + gap, y, half, height, Chess.ChessText("chess_play_black"), Chess.setup_color === Engine.CHESS_BLACK)) {
        nativeSet(nativeRef(Chess.setup_color), Engine.CHESS_BLACK);
    }
    y += height + gap;
    let cancel_width = (Game.computer_started ? half : 0n);
    if (Game.computer_started && ActionButton(8712n, x, y, half, height, Chess.ChessText("chess_cancel"), false)) {
        nativeSet(nativeRef(Chess.setup_open), false);
    }
    let start_x = (Game.computer_started ? x + half + gap : x);
    if ((<Button session={Chess.frame.session} props={{
        id: 8713n,
        bounds: Bounds(start_x, y, width - cancel_width - ((Game.computer_started ? gap : 0n)), height),
        label: Chess.ChessText("chess_start"),
        fit_content: true,
        tone: ButtonTone.ButtonToneAccent,
        emphasis: ButtonEmphasis.ButtonEmphasisFilled
    }} />)) {
        Game.ComputerNewGame(Chess.setup_level, Chess.setup_color, Chess.state.time);
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_COMPUTER);
        nativeSet(nativeRef(Chess.setup_open), false);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.hint_move), 0n);
        nativeSet(nativeRef(Chess.hint_text), "");
    }
    return y + height;
}

function ComputerView(top: s32): void {
    let margin = ColumnLeft();
    let width = ColumnWidth();
    if (Chess.board_game !== Chess.CHESS_BOARD_COMPUTER) {
        Game.ComputerShow();
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_COMPUTER);
        nativeSet(nativeRef(Chess.board_stale), false);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.promotion_from), (-1n));
        if ((!Game.computer_started)) {
            nativeSet(nativeRef(Chess.setup_open), true);
        }
    }
    if (Chess.hint_busy) {
        if (Engine.ChessSearchRun(80n)) {
            nativeSet(nativeRef(Chess.hint_busy), false);
            nativeSet(nativeRef(Chess.hint_move), Engine.ChessSearchMove());
            nativeSet(nativeRef(Chess.hint_text), (Chess.hint_move !== 0n ? Chess.FormatLocaleText("chess_suggestion", Engine.ChessMoveSan(Chess.hint_move)) : ""));
        } else {
            Chess.SmoothFramesHost(2n);
        }
    }
    if (Game.ComputerTurn() && (!Chess.setup_open) && (!Chess.hint_busy)) {
        Chess.BoardReady();
        if (Game.ComputerThink(Chess.frame.now)) {
            Chess.SmoothFramesHost(2n);
        }
    }
    let status = Chess.ChessText("chess_your_move");
    if ((!Game.computer_started)) {
        status = Chess.ChessText("chess_choose_game");
    } else {
        if (Game.ChessFinished(Game.board_result)) {
            status = Chess.ResultText(Game.board_result, Game.computer_player, "");
        } else {
            if (Game.computer_thinking || Game.board_side !== Game.computer_player) {
                status = Chess.ChessText("chess_thinking");
            } else {
                if (Game.board_check >= 0n) {
                    status = Chess.ChessText("chess_check");
                }
            }
        }
    }
    Line(u64(8800n), margin, top, width, Chess.Scale(44n), status, true);
    top += Chess.Scale(52n);
    let controls = (Chess.setup_open ? Chess.Scale(160n) : Chess.Scale(148n));
    let size = BoardSize(top, controls);
    let left = (Chess.frame.width - size) / 2n;
    let interactive = Game.computer_started && (!Chess.setup_open) && (!Game.computer_thinking) && (!Chess.hint_busy) && Game.board_side === Game.computer_player && (!Game.ChessFinished(Game.board_result));
    let move = DrawBoard(left, top, size, (Game.computer_player === Engine.CHESS_BLACK) !== Chess.board_flipped, Game.computer_player, interactive);
    if (move !== 0n) {
        Chess.BoardReady();
        if (Game.ComputerPlay(move)) {
            nativeSet(nativeRef(Chess.hint_move), 0n);
            nativeSet(nativeRef(Chess.hint_text), "");
            Chess.SmoothFramesHost(2n);
        }
    }
    let y = top + size + Chess.Scale(16n);
    if (Chess.setup_open) {
        DrawSetup(margin, y, width);
        return;
    }
    let gap = Chess.Scale(8n);
    let third = (width - gap * 2n) / 3n;
    {
        let summary = (Chess.hint_busy ? Chess.ChessText("chess_thinking") : Chess.hint_text);
        if (summary === "" && Game.board_last_san !== "") {
            summary = Chess.FormatLocaleText("chess_last_move", Game.board_last_san);
        }
        Label(u64(8830n), margin, y - Chess.Scale(8n), width, Chess.Scale(28n), summary);
    }
    y += Chess.Scale(24n);
    let playing = Game.computer_started && (!Game.ChessFinished(Game.board_result));
    if (ActionButton(8822n, margin, y, third, Chess.Scale(40n), Chess.ChessText((Chess.hint_busy ? "chess_cancel" : "chess_hint")), (!Chess.hint_busy) && ((!playing) || Game.computer_thinking || Game.board_side !== Game.computer_player))) {
        if (Chess.hint_busy) {
            Engine.ChessSearchCancel();
            nativeSet(nativeRef(Chess.hint_busy), false);
        } else {
            Chess.BoardReady();
            nativeSet(nativeRef(Chess.hint_move), 0n);
            nativeSet(nativeRef(Chess.hint_text), "");
            Engine.ChessSearchBegin(4n, 14000n, true, 0n, Game.computer_seed);
            nativeSet(nativeRef(Chess.hint_busy), true);
            Chess.SmoothFramesHost(2n);
        }
    }
    if (ActionButton(8823n, margin + third + gap, y, third, Chess.Scale(40n), Chess.ChessText("chess_undo"), (!Game.computer_started) || (Game.board_count < ((Game.computer_player === Engine.CHESS_BLACK ? 2n : 1n)) && Game.computer_resigned === 0n))) {
        nativeSet(nativeRef(Chess.hint_busy), false);
        nativeSet(nativeRef(Chess.hint_move), 0n);
        nativeSet(nativeRef(Chess.hint_text), "");
        Chess.BoardReady();
        Game.ComputerUndo();
        nativeSet(nativeRef(Chess.selected), (-1n));
    }
    if (ActionButton(8824n, margin + (third + gap) * 2n, y, third, Chess.Scale(40n), Chess.ChessText("chess_flip"), false)) {
        nativeSet(nativeRef(Chess.board_flipped), (!Chess.board_flipped));
        nativeSet(nativeRef(Chess.selected), (-1n));
    }
    y += Chess.Scale(48n);
    if (ActionButton(8820n, margin, y, third, Chess.Scale(40n), Chess.ChessText("chess_resign"), (!playing))) {
        Engine.ChessSearchCancel();
        nativeSet(nativeRef(Chess.hint_busy), false);
        Game.ComputerResign();
        nativeSet(nativeRef(Chess.selected), (-1n));
    }
    if (ActionButton(8821n, margin + third + gap, y, third, Chess.Scale(40n), Chess.ChessText("chess_new_game"), false)) {
        Engine.ChessSearchCancel();
        nativeSet(nativeRef(Chess.hint_busy), false);
        nativeSet(nativeRef(Game.computer_thinking), false);
        nativeSet(nativeRef(Chess.setup_level), Game.computer_level);
        nativeSet(nativeRef(Chess.setup_color), Game.computer_player);
        nativeSet(nativeRef(Chess.setup_open), true);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.promotion_from), (-1n));
    }
    if (ActionButton(8825n, margin + (third + gap) * 2n, y, third, Chess.Scale(40n), Chess.ChessText("chess_review"), (!Game.computer_started))) {
        Chess.StudyOpen();
    }
}

function NotationView(top: s32): void {
    if (Chess.import_open) {
        ImportView(top);
        ;;
        return;
    }
    let margin = ColumnLeft();
    let width = ColumnWidth();
    let half = (width - Chess.Scale(8n)) / 2n;
    if (ChoiceButton(8960n, margin, top, half, Chess.Scale(40n), "PGN", (!Chess.notation_fen))) {
        nativeSet(nativeRef(Chess.notation_fen), false);
        nativeSet(nativeRef(Chess.notation_cursor), 0n);
        nativeSet(nativeRef(Chess.notation_anchor), 0n);
        nativeSet(nativeRef(Chess.notation_scroll), 0n);
    }
    if (ChoiceButton(8961n, margin + half + Chess.Scale(8n), top, half, Chess.Scale(40n), "FEN", Chess.notation_fen)) {
        nativeSet(nativeRef(Chess.notation_fen), true);
        nativeSet(nativeRef(Chess.notation_cursor), 0n);
        nativeSet(nativeRef(Chess.notation_anchor), 0n);
        nativeSet(nativeRef(Chess.notation_scroll), 0n);
    }
    let value = (Chess.notation_fen ? Chess.study_fen : Chess.study_pgn);
    top += Chess.Scale(48n);
    Line(u64(8962n), margin, top, width, Chess.Scale(48n), Chess.ChessText("chess_export_help"), false);
    top += Chess.Scale(56n);
    let height = Chess.frame.height - Chess.frame.bottom - top - Chess.Scale(60n);
    if (height < Chess.Scale(80n)) {
        height = Chess.Scale(80n);
    }
    let edited = (<TextArea session={Chess.frame.session} props={{
        key: u64(8963n),
        focus_id: 8963n,
        bounds: Bounds(margin, top, width, height),
        value: value,
        label: (Chess.notation_fen ? "FEN" : "PGN"),
        read_only: true,
        wrap: true,
        cursor: Chess.notation_cursor,
        anchor: Chess.notation_anchor,
        scroll_y: Chess.notation_scroll,
        focused: Chess.notation_focused,
        selecting: Chess.notation_selecting,
        input: AreaInput(Chess.notation_copy, Chess.notation_copy, Chess.notation_copy, false)
    }} />);
    nativeSet(nativeRef(Chess.notation_copy), false);
    nativeSet(nativeRef(Chess.notation_cursor), edited.cursor);
    nativeSet(nativeRef(Chess.notation_anchor), edited.anchor);
    nativeSet(nativeRef(Chess.notation_scroll), edited.scroll_y);
    nativeSet(nativeRef(Chess.notation_focused), edited.focused);
    nativeSet(nativeRef(Chess.notation_selecting), edited.selecting);
    top += height + Chess.Scale(8n);
    let third = (width - Chess.Scale(16n)) / 3n;
    if (ActionButton(8964n, margin, top, third, Chess.Scale(40n), Chess.ChessText("chess_copy"), false)) {
        nativeSet(nativeRef(Chess.notation_copy), true);
    }
    if (ActionButton(8966n, margin + third + Chess.Scale(8n), top, third, Chess.Scale(40n), Chess.ChessText("chess_import"), false)) {
        nativeSet(nativeRef(Chess.import_open), true);
        nativeSet(nativeRef(Chess.import_focus), true);
        nativeSet(nativeRef(Chess.import_job), nativeInit<Importer.ChessImport>({}));
    }
    if (ActionButton(8965n, margin + (third + Chess.Scale(8n)) * 2n, top, third, Chess.Scale(40n), Chess.ChessText("chess_back_board"), false)) {
        nativeSet(nativeRef(Chess.notation_open), false);
    }
}

function ImportView(top: s32): void {
    if (Chess.import_busy) {
        Importer.ImportStep(nativeRef(Chess.import_job), nativeRef(Chess.import_line));
        if (Chess.import_job.done) {
            nativeSet(nativeRef(Chess.study_line), Chess.import_line);
            nativeSet(nativeRef(Chess.import_busy), false);
            nativeSet(nativeRef(Chess.import_open), false);
            nativeSet(nativeRef(Chess.notation_open), false);
            nativeSet(nativeRef(Chess.study_scroll), 0n);
            Chess.StudyRefresh();
            return;
        }
        if (Chess.import_job.error !== 0n) {
            nativeSet(nativeRef(Chess.import_busy), false);
            Chess.StudyRefresh();
        } else {
            Chess.SmoothFramesHost(2n);
        }
    }
    let margin = ColumnLeft();
    let width = ColumnWidth();
    let half = (width - Chess.Scale(8n)) / 2n;
    if (ChoiceButton(8970n, margin, top, half, Chess.Scale(40n), "PGN", (!Chess.notation_fen))) {
        nativeSet(nativeRef(Chess.import_busy), false);
        nativeSet(nativeRef(Chess.notation_fen), false);
        nativeSet(nativeRef(Chess.import_job), nativeInit<Importer.ChessImport>({}));
        Chess.StudyRefresh();
    }
    if (ChoiceButton(8971n, margin + half + Chess.Scale(8n), top, half, Chess.Scale(40n), "FEN", Chess.notation_fen)) {
        nativeSet(nativeRef(Chess.import_busy), false);
        nativeSet(nativeRef(Chess.notation_fen), true);
        nativeSet(nativeRef(Chess.import_job), nativeInit<Importer.ChessImport>({}));
        Chess.StudyRefresh();
    }
    top += Chess.Scale(48n);
    Line(u64(8972n), margin, top, width, Chess.Scale(80n), Chess.ChessText("chess_import_help"), false);
    top += Chess.Scale(88n);
    let height = Chess.frame.height - Chess.frame.bottom - top - Chess.Scale(108n);
    if (height < Chess.Scale(60n)) {
        height = Chess.Scale(60n);
    }
    let edited = (<TextArea session={Chess.frame.session} props={{
        key: u64(8973n),
        focus_id: 8973n,
        bounds: Bounds(margin, top, width, height),
        value: Chess.import_text,
        label: Chess.ChessText("chess_import_text"),
        wrap: true,
        disabled: Chess.import_busy,
        max_bytes: Importer.CHESS_IMPORT_BYTES,
        cursor: Chess.import_cursor,
        anchor: Chess.import_anchor,
        scroll_y: Chess.import_scroll,
        focused: Chess.import_focused,
        selecting: Chess.import_selecting,
        input: AreaInput(Chess.import_focus || Chess.import_paste, Chess.import_paste, false, Chess.import_paste)
    }} />);
    nativeSet(nativeRef(Chess.import_focus), false);
    nativeSet(nativeRef(Chess.import_paste), false);
    if (edited.edit.changed && edited.edit.start >= 0n && edited.edit.end >= edited.edit.start && edited.edit.end <= Chess.import_text.count) {
        let out: Vec<u8> = nativeInit<Vec<u8>>({});
        BuilderPrint(nativeRef(out), "%", nativeSlice(Chess.import_text, 0n, edited.edit.start));
        BuilderPrint(nativeRef(out), "%", edited.edit.replacement);
        BuilderPrint(nativeRef(out), "%", nativeSlice(Chess.import_text, edited.edit.end));
        nativeSet(nativeRef(Chess.import_text), BuilderFinish(out));
        nativeSet(nativeRef(Chess.import_job.error), 0n);
    }
    nativeSet(nativeRef(Chess.import_cursor), edited.cursor);
    nativeSet(nativeRef(Chess.import_anchor), edited.anchor);
    nativeSet(nativeRef(Chess.import_scroll), edited.scroll_y);
    nativeSet(nativeRef(Chess.import_focused), edited.focused);
    nativeSet(nativeRef(Chess.import_selecting), edited.selecting);
    top += height + Chess.Scale(4n);
    let message = "";
    if (Chess.import_busy) {
        message = Chess.ChessText("chess_importing");
    }
    if (Chess.import_job.error !== 0n) {
        let key = "chess_import_error";
        if (Chess.import_job.error === Importer.CHESS_IMPORT_MOVE) {
            key = "chess_import_move_error";
        }
        if (Chess.import_job.error === Importer.CHESS_IMPORT_VARIANT) {
            key = "chess_import_variant_error";
        }
        if (Chess.import_job.error === Importer.CHESS_IMPORT_LIMIT) {
            key = "chess_import_limit_error";
        }
        message = Chess.ChessText(key);
    }
    Line(u64(8974n), margin, top, width, Chess.Scale(52n), message, false);
    top += Chess.Scale(56n);
    let third = (width - Chess.Scale(16n)) / 3n;
    if (ActionButton(8975n, margin, top, third, Chess.Scale(40n), Chess.ChessText("chess_paste"), Chess.import_busy)) {
        nativeSet(nativeRef(Chess.import_paste), true);
    }
    if (ActionButton(8976n, margin + third + Chess.Scale(8n), top, third, Chess.Scale(40n), Chess.ChessText("chess_import_open"), Chess.import_busy || Chess.import_text === "")) {
        Importer.ImportBegin(nativeRef(Chess.import_job), nativeRef(Chess.import_line), Chess.import_text, Chess.notation_fen);
        nativeSet(nativeRef(Chess.import_busy), Chess.import_job.error === 0n);
        Chess.SmoothFramesHost(2n);
    }
    if (ActionButton(8977n, margin + (third + Chess.Scale(8n)) * 2n, top, third, Chess.Scale(40n), Chess.ChessText("chess_cancel"), false)) {
        nativeSet(nativeRef(Chess.import_busy), false);
        nativeSet(nativeRef(Chess.import_open), false);
        nativeSet(nativeRef(Chess.notation_open), false);
        Chess.StudyRefresh();
    }
}

// Study uses a separate line, leaving the saved computer game untouched.
function StudyView(top: s32): void {
    if ((!Chess.study_loaded)) {
        Chess.StudyOpen();
    }
    if (Chess.notation_open) {
        NotationView(top);
        return;
    }
    Chess.StudyAnalyze();
    let margin = ColumnLeft();
    let width = ColumnWidth();
    let progress: Vec<u8> = nativeInit<Vec<u8>>({});
    BuilderPrint(nativeRef(progress), "%  % / %", Chess.ChessText("chess_review"), Chess.study_line.cursor, Chess.study_line.count);
    Line(u64(8920n), margin, top, width, Chess.Scale(36n), BuilderFinish(progress), true);
    top += Chess.Scale(44n);
    let size = BoardSize(top, Chess.Scale(236n));
    let left = (Chess.frame.width - size) / 2n;
    let move = DrawBoard(left, top, size, (Game.computer_player === Engine.CHESS_BLACK) !== Chess.board_flipped, Game.board_side, (!Chess.study_busy));
    if (Chess.study_scanned && Chess.study_analysis) {
        let score: s32 = Chess.study_score;
        if (score < -400n) { score = -400n; }
        if (score > 400n) { score = 400n; }
        let white_height = (size * (score + 500n)) / 1000n;
        (<Box session={Chess.frame.session} props={{
            key: u64(8921n),
            bounds: Bounds(left - Chess.Scale(10n), top, Chess.Scale(6n), size),
            fill: nativeInit<Color>({r: 30n, g: 74n, b: 64n, a: 255n})
        }} />);
        let flipped = (Game.computer_player === Engine.CHESS_BLACK) !== Chess.board_flipped;
        (<Box session={Chess.frame.session} props={{
            key: u64(8922n),
            bounds: Bounds(left - Chess.Scale(10n), (flipped ? top : top + size - white_height), Chess.Scale(6n), white_height),
            fill: nativeInit<Color>({r: 246n, g: 241n, b: 231n, a: 255n})
        }} />);
    }
    if (move !== 0n && Notation.NotationPlay(nativeRef(Chess.study_line), move)) {
        Chess.StudyRefresh();
    }
    let y = top + size + Chess.Scale(12n);
    let gap = Chess.Scale(8n);
    let fourth = (width - gap * 3n) / 4n;
    let labels: [string, string, string, string] = ["chess_first", "chess_previous", "chess_next", "chess_latest"];
    let index: s32 = 0n;
    while (index < 4n) {
        let disabled = (index < 2n ? Chess.study_line.cursor === 0n : Chess.study_line.cursor === Chess.study_line.count);
        if (ActionButton(8930n + index, margin + index * (fourth + gap), y, fourth, Chess.Scale(36n), Chess.ChessText(labels[index]), disabled)) {
            if (index === 0n) {
                nativeSet(nativeRef(Chess.study_line.cursor), 0n);
            } else {
                if (index === 1n) {
                    nativeSet(nativeRef(Chess.study_line.cursor), (Chess.study_line.cursor - 1n));
                } else {
                    if (index === 2n) {
                        nativeSet(nativeRef(Chess.study_line.cursor), (Chess.study_line.cursor + 1n));
                    } else {
                        nativeSet(nativeRef(Chess.study_line.cursor), Chess.study_line.count);
                    }
                }
            }
            Chess.StudyRefresh();
        }
        index += 1n;
    }
    y += Chess.Scale(44n);
    let third = (width - gap * 2n) / 3n;
    if (ChoiceButton(8940n, margin, y, third, Chess.Scale(36n), Chess.ChessText("chess_analysis"), Chess.study_analysis)) {
        Engine.ChessSearchCancel();
        nativeSet(nativeRef(Chess.study_busy), false);
        nativeSet(nativeRef(Chess.study_analysis), (!Chess.study_analysis));
        nativeSet(nativeRef(Chess.study_scanned), false);
        nativeSet(nativeRef(Chess.study_move), 0n);
        nativeSet(nativeRef(Chess.study_summary), "");
    }
    if (ActionButton(8941n, margin + third + gap, y, third, Chess.Scale(36n), Chess.ChessText("chess_flip"), false)) {
        nativeSet(nativeRef(Chess.board_flipped), (!Chess.board_flipped));
        nativeSet(nativeRef(Chess.selected), (-1n));
    }
    if (ActionButton(8942n, margin + (third + gap) * 2n, y, third, Chess.Scale(36n), Chess.ChessText("chess_notation"), false)) {
        Engine.ChessSearchCancel();
        nativeSet(nativeRef(Chess.study_busy), false);
        nativeSet(nativeRef(Chess.notation_open), true);
        nativeSet(nativeRef(Chess.notation_cursor), 0n);
        nativeSet(nativeRef(Chess.notation_anchor), 0n);
    }
    y += Chess.Scale(44n);
    Label(u64(8943n), margin, y, width, Chess.Scale(28n), (Chess.study_busy ? Chess.ChessText("chess_thinking") : Chess.study_summary));
    y += Chess.Scale(32n);
    let first: s32 = (Chess.study_line.first_side === Engine.CHESS_BLACK ? 1n : 0n);
    const history = Scroll({session: Chess.frame.session, props: nativeInit<NativeScroll.Props>({key: u64(8950n), bounds: Bounds(margin, y, width, Chess.Scale(88n)), content_height: ((Chess.study_line.count + first + 1n) / 2n) * Chess.Scale(32n), scroll_offset: Chess.study_scroll}),
        children: (history: NativeScroll.ScrollResult): void => {
            let at: s32 = 0n;
            let half = (width - gap) / 2n;
            while (at < Chess.study_line.count) {
                let ply = at + first;
                let row_y = s32(history.content.y) + (ply / 2n) * Chess.Scale(32n);
                if (row_y + Chess.Scale(32n) >= y && row_y < y + Chess.Scale(88n)) {
                    if (ChoiceButton(10000n + at, margin + (ply % 2n) * (half + gap), row_y, half, Chess.Scale(30n), Notation.NotationMoveLabel(nativeRef(Chess.study_line), at), Chess.study_line.cursor === at + 1n)) {
                        nativeSet(nativeRef(Chess.study_line.cursor), at + 1n);
                        Chess.StudyRefresh();
                    }
                }
                at += 1n;
            }
        }
    });
    nativeSet(nativeRef(Chess.study_scroll), history.scroll_offset);
}

// Shared records stay native; invitations, game rows and their actions are composed here.
function FriendsView(top: s32): void {
    let margin = ColumnLeft();
    let width = ColumnWidth();
    if ((!Chess.state.signed_in)) {
        Line(u64(9000n), margin, top, width, Chess.Scale(64n), Chess.ChessText("chess_sign_in"), false);
        return;
    }
    let row_height = Chess.Scale(56n);
    let gap = Chess.Scale(8n);
    let heading = Chess.Scale(36n);
    let rows: s32 = 0n;
    let index: s32 = 0n;
    while (index < Game.invite_count) {
        if (Game.invites[index].incoming || Game.invites[index].status !== "accepted") {
            rows += 1n;
        }
        index += 1n;
    }
    let games: s32 = 0n;
    index = 0n;
    while (index < Game.online_count) {
        if ((!Chess.IsHidden(Game.online[index].id))) {
            games += 1n;
        }
        index += 1n;
    }
    let content = heading * 3n + (rows + games) * (row_height + gap) + Chess.state.friend_count * (row_height + gap);
    if (Chess.state.friend_count === 0n) {
        content += Chess.Scale(64n);
    }
    if (rows + games === 0n) {
        content += Chess.Scale(48n);
    }
    const scroll = Scroll({session: Chess.frame.session, props: nativeInit<NativeScroll.Props>({key: u64(9010n), bounds: Bounds(margin, top, width, Chess.frame.height - Chess.frame.bottom - top - Chess.Scale(8n)), content_height: content, scroll_offset: Chess.friends_scroll}),
        children: (scroll: NativeScroll.ScrollResult): void => {
            let x = s32(scroll.content.x);
            let y = s32(scroll.content.y);
            let width = s32(scroll.content.width);
            let busy = Game.pending !== Game.CHESS_PENDING_NONE;
            if (Chess.NoticeText().count > 0n) {
                Line(u64(9019n), x, y, width, heading, Chess.NoticeText(), false);
                y += heading;
            }
            Line(u64(9020n), x, y, width, heading, Chess.ChessText("chess_games_title"), false);
            y += heading;
            if (rows + games === 0n) {
                Line(u64(9021n), x, y, width, Chess.Scale(40n), Chess.ChessText("chess_no_games"), false);
                y += Chess.Scale(48n);
            }
            let button_width = Chess.Scale(96n);
            let index: s32 = 0n;
            while (index < Game.invite_count) {
                let invite = Game.invites[index];
                let name = Chess.DisplayName(invite.other_name, invite.other);
                let id = 9100n + index * 4n;
                if (invite.incoming && invite.status === "pending") {
                    Line(u64(id), x, y, width - button_width * 2n - gap * 2n, row_height, Chess.FormatLocaleText("chess_invites_you", name), false);
                    if (ActionButton(id + 1n, x + width - button_width * 2n - gap, y + Chess.Scale(8n), button_width, Chess.Scale(40n), Chess.ChessText("chess_decline"), busy)) {
                        Game.OnlineAnswer(invite, false);
                    }
                    if ((<Button session={Chess.frame.session} props={{
                        id: id + 2n,
                        bounds: Bounds(x + width - button_width, y + Chess.Scale(8n), button_width, Chess.Scale(40n)),
                        label: Chess.ChessText("chess_accept"),
                        disabled: busy,
                        fit_content: true,
                        tone: ButtonTone.ButtonToneAccent,
                        emphasis: ButtonEmphasis.ButtonEmphasisFilled
                    }} />)) {
                        Game.OnlineAnswer(invite, true);
                    }
                    y += row_height + gap;
                } else {
                    if ((!invite.incoming) && invite.status !== "accepted") {
                        let key = (invite.status === "declined" ? "chess_declined" : "chess_waiting_for");
                        Line(u64(id), x, y, width - button_width - gap, row_height, Chess.FormatLocaleText(key, name), false);
                        let label = (invite.status === "declined" ? "chess_remove" : "chess_cancel");
                        if (ActionButton(id + 1n, x + width - button_width, y + Chess.Scale(8n), button_width, Chess.Scale(40n), Chess.ChessText(label), busy)) {
                            Game.OnlineRemove(invite.shared_id);
                        }
                        y += row_height + gap;
                    }
                }
                index += 1n;
            }
            index = 0n;
            while (index < Game.online_count) {
                let game = Game.online[index];
                if ((!Chess.IsHidden(game.id))) {
                    if ((<Button session={Chess.frame.session} props={{
                        id: 9200n + index,
                        bounds: Bounds(x, y, width, row_height),
                        label: Chess.DisplayName(game.opponent_name, game.opponent),
                        detail: Chess.GameStatusText(game),
                        selected: Game.OnlineMyTurn(game),
                        fit_content: true,
                        tone: ((Game.OnlineMyTurn(game) ? ButtonTone.ButtonToneAccent : ButtonTone.ButtonToneNeutral)),
                        emphasis: ButtonEmphasis.ButtonEmphasisSoft
                    }} />)) {
                        nativeSet(nativeRef(Chess.open_game), game.id);
                        nativeSet(nativeRef(Chess.view), Chess.CHESS_VIEW_FRIEND_GAME);
                        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
                    }
                    y += row_height + gap;
                }
                index += 1n;
            }
            Line(u64(9030n), x, y, width, heading, Chess.ChessText("chess_invite_title"), false);
            y += heading;
            if (Chess.state.friend_count === 0n) {
                Line(u64(9031n), x, y, width, Chess.Scale(56n), Chess.ChessText("chess_no_friends"), false);
            }
            index = 0n;
            while (index < Chess.state.friend_count) {
                let friend = Chess.AppFriendHost(index);
                let friend_busy = Chess.FriendBusy(friend.id);
                let id = 9300n + index * 2n;
                Label(u64(id), x, y, width - button_width - gap, row_height, Chess.DisplayName(friend.name, friend.id));
                if (ActionButton(id + 1n, x + width - button_width, y + Chess.Scale(8n), button_width, Chess.Scale(40n), Chess.ChessText((friend_busy ? "chess_invited" : "chess_invite")), busy || friend_busy)) {
                    Game.OnlineInvite(Chess.state.name, Chess.ChessText("chess_title"), friend.id, Chess.state.time, Chess.frame.now);
                }
                y += row_height + gap;
                index += 1n;
            }
        }
    });
    nativeSet(nativeRef(Chess.friends_scroll), scroll.scroll_offset);
}

function FriendGameView(top: s32): void {
    let margin = ColumnLeft();
    let width = ColumnWidth();
    let index = Game.OnlineFind(Chess.open_game);
    if (index < 0n) {
        nativeSet(nativeRef(Chess.view), Chess.CHESS_VIEW_FRIENDS);
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        return;
    }
    let game = Game.online[index];
    let sending = Game.pending !== Game.CHESS_PENDING_NONE && Game.pending_game === game.id;
    if ((!game.checked)) {
        Game.OnlineCheckNext();
        nativeSet(nativeRef(Chess.board_stale), true);
        game = Game.online[index];
    }
    if ((Chess.board_game !== Chess.CHESS_BOARD_FRIEND || Chess.board_revision !== game.revision) && (!sending)) {
        Game.BoardLoad(game.moves, game.resigned);
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_FRIEND);
        nativeSet(nativeRef(Chess.board_revision), game.revision);
        nativeSet(nativeRef(Chess.board_stale), false);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.promotion_from), (-1n));
    }
    let opponent = Chess.DisplayName(game.opponent_name, game.opponent);
    let status = "";
    if (sending) {
        status = Chess.ChessText("chess_sending");
    } else {
        if ((!game.valid)) {
            status = Chess.ChessText("chess_game_damaged");
        } else {
            if (Game.ChessFinished(Game.board_result)) {
                status = Chess.ResultText(Game.board_result, game.my_color, opponent);
            } else {
                if (Game.board_side === game.my_color) {
                    status = Chess.ChessText((Game.board_check >= 0n ? "chess_check" : "chess_your_move"));
                } else {
                    status = Chess.FormatLocaleText("chess_their_move", opponent);
                }
            }
        }
    }
    if (Chess.NoticeText().count > 0n) {
        status = Chess.NoticeText();
    }
    Line(u64(8900n), margin, top, width, Chess.Scale(44n), status, true);
    top += Chess.Scale(52n);
    let size = BoardSize(top, Chess.Scale(64n));
    let left = (Chess.frame.width - size) / 2n;
    let interactive = game.valid && (!sending) && Game.pending === Game.CHESS_PENDING_NONE && (!Game.ChessFinished(Game.board_result)) && Game.board_side === game.my_color;
    let move = DrawBoard(left, top, size, game.my_color === Engine.CHESS_BLACK, game.my_color, interactive);
    if (move !== 0n) {
        Chess.BoardReady();
        if (Game.BoardPlay(move) && (!Game.OnlineSend(index, game.resigned, Game.CHESS_PENDING_MOVE))) {
            Chess.Notice("chess_send_failed");
            nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        }
    }
    let y = top + size + Chess.Scale(16n);
    let gap = Chess.Scale(8n);
    let half = (width - gap) / 2n;
    if (ActionButton(8910n, margin, y, half, Chess.Scale(40n), Chess.ChessText("chess_back"), false)) {
        nativeSet(nativeRef(Chess.view), Chess.CHESS_VIEW_FRIENDS);
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.promotion_from), (-1n));
        return;
    }
    let finished = game.checked && Game.ChessFinished(game.result);
    let mine = game.owner === Chess.state.account;
    if (finished) {
        if (ActionButton(8911n, margin + half + gap, y, half, Chess.Scale(40n), Chess.ChessText("chess_remove"), Game.pending !== Game.CHESS_PENDING_NONE)) {
            if (mine) {
                Game.OnlineRemove(game.id);
            } else {
                Chess.Hide(game.id);
            }
            nativeSet(nativeRef(Chess.view), Chess.CHESS_VIEW_FRIENDS);
            nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        }
    } else {
        if (ActionButton(8911n, margin + half + gap, y, half, Chess.Scale(40n), Chess.ChessText("chess_resign"), Game.pending !== Game.CHESS_PENDING_NONE || (!game.valid))) {
            if ((!Game.OnlineSend(index, game.my_color + 1n, Game.CHESS_PENDING_RESIGN))) {
                Chess.Notice("chess_send_failed");
            }
        }
    }
}

export function ChessView(): AppMessage {
    nativeSet(nativeRef(Chess.frame), Chess.ReadAppUiHost());
    if (Chess.state.signed_in && Chess.state.shared_revision !== Game.online_revision) {
        Game.OnlineReload(Chess.state);
        if (Chess.view === Chess.CHESS_VIEW_FRIEND_GAME && Game.pending === Game.CHESS_PENDING_NONE) {
            nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        }
    }
    if (Game.pending !== Game.CHESS_PENDING_NONE && Chess.state.shared_status !== Node.APP_SHARED_SENDING) {
        let failed = Chess.state.shared_status === Node.APP_SHARED_FAILED || Chess.state.shared_status === Node.APP_SHARED_UNAVAILABLE;
        if (failed) {
            Chess.Notice("chess_send_failed");
        } else {
            if (Chess.state.shared_status === Node.APP_SHARED_CONFLICT) {
                let moving = Game.pending === Game.CHESS_PENDING_MOVE || Game.pending === Game.CHESS_PENDING_RESIGN;
                Chess.Notice((moving ? "chess_game_changed" : "chess_send_failed"));
            }
        }
        Game.OnlineSettle(Chess.state.shared_status);
        if (Chess.view === Chess.CHESS_VIEW_FRIEND_GAME) {
            nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        }
    }
    if ((!Game.computer_thinking) && (Chess.view === Chess.CHESS_VIEW_FRIENDS || Chess.view === Chess.CHESS_VIEW_FRIEND_GAME) && Game.OnlineCheckNext()) {
        nativeSet(nativeRef(Chess.board_stale), true);
    }
    let margin = ColumnLeft();
    let width = ColumnWidth();
    let gap = Chess.Scale(8n);
    let third = (width - gap * 2n) / 3n;
    let top = Chess.frame.top + Chess.Scale(12n);
    if (ChoiceButton(8720n, margin, top, third, Chess.Scale(40n), Chess.ChessText("chess_tab_computer"), Chess.view === Chess.CHESS_VIEW_COMPUTER) && Chess.view !== Chess.CHESS_VIEW_COMPUTER) {
        Engine.ChessSearchCancel();
        nativeSet(nativeRef(Chess.study_busy), false);
        nativeSet(nativeRef(Chess.hint_busy), false);
        nativeSet(nativeRef(Chess.import_busy), false);
        nativeSet(nativeRef(Chess.import_open), false);
        nativeSet(nativeRef(Game.computer_thinking), false);
        nativeSet(nativeRef(Chess.view), Chess.CHESS_VIEW_COMPUTER);
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.promotion_from), (-1n));
    }
    if (ChoiceButton(8721n, margin + third + gap, top, third, Chess.Scale(40n), Chess.ChessText("chess_tab_friends"), Chess.view === Chess.CHESS_VIEW_FRIENDS || Chess.view === Chess.CHESS_VIEW_FRIEND_GAME) && Chess.view !== Chess.CHESS_VIEW_FRIENDS && Chess.view !== Chess.CHESS_VIEW_FRIEND_GAME) {
        Engine.ChessSearchCancel();
        nativeSet(nativeRef(Game.computer_thinking), false);
        nativeSet(nativeRef(Chess.import_busy), false);
        nativeSet(nativeRef(Chess.import_open), false);
        nativeSet(nativeRef(Chess.hint_busy), false);
        nativeSet(nativeRef(Chess.hint_move), 0n);
        nativeSet(nativeRef(Chess.study_busy), false);
        nativeSet(nativeRef(Chess.view), Chess.CHESS_VIEW_FRIENDS);
        nativeSet(nativeRef(Chess.board_game), Chess.CHESS_BOARD_NONE);
        nativeSet(nativeRef(Chess.selected), (-1n));
        nativeSet(nativeRef(Chess.promotion_from), (-1n));
        if (Chess.state.signed_in) {
            Chess.RefreshAppSharedHost();
        }
    }
    if (ChoiceButton(8722n, margin + (third + gap) * 2n, top, third, Chess.Scale(40n), Chess.ChessText("chess_tab_study"), Chess.view === Chess.CHESS_VIEW_STUDY) && Chess.view !== Chess.CHESS_VIEW_STUDY) {
        Chess.StudyEnter();
    }
    top += Chess.Scale(52n);
    if (Chess.view === Chess.CHESS_VIEW_COMPUTER) {
        ComputerView(top);
    } else {
        if (Chess.view === Chess.CHESS_VIEW_FRIENDS) {
            FriendsView(top);
        } else {
            if (Chess.view === Chess.CHESS_VIEW_STUDY) {
                StudyView(top);
            } else {
                FriendGameView(top);
            }
        }
    }
    return Chess.Finish();
}
