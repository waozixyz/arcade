// A minimal lifecycle fixture for the catalog transport and identity test.
import { parseJson, service, type Element } from "ziran";
import { isObject } from "ziran/json/json";

const records = service("records");

export function hostedView(): Element {
  return <div>Arcade transport test</div>;
}

export function hostedCommand(text: string): string | undefined {
  const request = parseJson(text);
  if (!request.ok || !isObject(request.value)) {
    return undefined;
  }
  if (request.value.mode === 1) {
    return JSON.stringify({
      code: 0x41505031,
      minimumApi: 1,
      identity: { id: "wurm", name: "Test guest", icon: "" }
    });
  }
  if (request.value.mode === 4) {
    const result = records(
      JSON.stringify({ op: "write", name: "campaign", value: "continued" })
    );
    return JSON.stringify({ code: 0, reply: result === "ok" ? "saved" : "failed" });
  }
  const previous = records(JSON.stringify({ op: "read", name: "campaign" }));
  return JSON.stringify({ code: 0, reply: previous === "original" ? "ok" : "failed" });
}
