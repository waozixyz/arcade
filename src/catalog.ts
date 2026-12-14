import games from "../games.json";
import bundled from "../build/bundled.json";
import ledger from "../apps/versions.json";
import publisher from "../packaging/node.json";
import labels from "./labels.json";
import { parseRelease } from "ziran/mesh/release";
import { verify } from "ziran/ed25519/keys";
import { encodeHex } from "ziran/bytes/hex";
import { decodeUtf8 } from "ziran/text/utf8";
import { start, startBytes } from "ziran/http/text";
import {
  openEmbeddedBytes,
  type EmbeddedBroker,
  type LuaImageBytes
} from "ziran/embedded-app/embedded";
import shoveyWide from "../assets/arcade/library/shovey-landscape.webp";
import shoveyTall from "../assets/arcade/library/shovey-portrait.webp";
import wurmWide from "../assets/arcade/library/wurm-landscape.webp";
import wurmTall from "../assets/arcade/library/wurm-portrait.webp";
import choanoWide from "../assets/arcade/library/choano-landscape.webp";
import choanoTall from "../assets/arcade/library/choano-portrait.webp";
import profileIcon from "../assets/hud/profile.webp";
import dewIcon from "../assets/arcade/library/hud-dew.webp";
import icon from "../site/icon-192.png";

export const node = publisher;
export const words = labels;
export const versions = ledger.node_apps;
export const library = games;
export const bundledImages = bundled;

export function openGuest(image: number[] | LuaImageBytes, broker: EmbeddedBroker) {
  return openEmbeddedBytes(image, broker, ["arcade"]);
}

export function refresh(url: string) {
  return start({
    url,
    method: "GET",
    body: "",
    headers: [],
    timeout: 20000,
    maxBytes: 65536
  });
}

export function fetchImage(url: string, maxBytes: number, timeout: number) {
  return startBytes({ url, headers: [], maxBytes, timeout });
}

export const artwork = {
  shovey: { wide: shoveyWide, tall: shoveyTall },
  wurm: { wide: wurmWide, tall: wurmTall },
  choano: { wide: choanoWide, tall: choanoTall },
  profile: profileIcon,
  dew: dewIcon,
  icon
};

export function signedLibrary(document: string) {
  const release = parseRelease(
    document,
    node.public_key,
    33554432,
    (signature, key, bytes) => {
      const message = decodeUtf8(bytes);
      if (message === undefined) {
        return false;
      }
      const checked = verify(encodeHex(key), message, encodeHex(signature));
      return checked.ok && checked.valid;
    }
  );
  if (
    release.valid &&
    release.appId === node.app_id &&
    release.keyId === node.key_id &&
    release.sequence > versions.arcade.sequence &&
    release.hostApi === 1 &&
    release.moduleApi === 2 &&
    release.dataSchema === 0 &&
    release.runtime === "kryon-app-v1" &&
    release.dependencies.length > 0
  ) {
    return release;
  }
  return undefined;
}
