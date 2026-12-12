// Immich Web Folders in the interface's language (Safelight 3.2.11, #326). Its
// text is keyed by the English: the Preferences section, the notice over
// Develop and the server's errors read it through api.i18n, and what it
// registers (the section's title) Safelight translates under the same key.
// Every locale file translates every key the extension shows.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "../safelight.json";
import { API_KEY_SECRET, CONNECTION_KEY, SERVER_KEY, SOURCE_ID } from "../src/connection";
import type { Message } from "../src/i18n";
import { activate } from "../src/index";
import { GB } from "../src/originals";
import { RenditionNotice } from "../src/RenditionNotice";
import { React } from "../src/rt";
import type { CatalogPhoto } from "../src/safelight";
import { ImmichSettings } from "../src/Settings";
import { fakeApi, type Rig } from "./support/fake-api";
import { SERVER, mockImmich, type MockOptions } from "./support/mock-immich";

afterEach(cleanup);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const locale = (code: string): Record<string, Message> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const TRANSLATED = manifest.languages.available.filter((code) => code !== "en");

const placeholders = (message: Message): string[] => {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((m): m is string => typeof m === "string");
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};

const CONN = { server: SERVER, userId: "user-1", userName: "Anna" };
const KEY = { [API_KEY_SECRET]: "good-key" };

/** The keys written in the source: every t("…") and every error the client
 *  can stop with, including the branches no render here reaches. */
function sourceKeys(): Set<string> {
  const keys = new Set<string>();
  for (const file of readdirSync(join(ROOT, "src"))) {
    if (!/\.tsx?$/.test(file) || file.endsWith(".d.ts")) continue;
    const source = readFileSync(join(ROOT, "src", file), "utf8");
    for (const m of source.matchAll(/(?:\bt|new ImmichError)\(\s*"([^"]+)"/g)) keys.add(m[1]);
  }
  return keys;
}

async function mount(rig: Rig) {
  activate(rig.api);
  await act(async () => {
    render(<ImmichSettings />);
  });
}

async function testConnection(address: string, key: string) {
  fireEvent.change(screen.getByLabelText("Server address"), { target: { value: address } });
  fireEvent.change(screen.getByLabelText("API key"), { target: { value: key } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Test connection" })));
}

/** Every key the extension asks for as it is used: registered, then the
 *  section through each outcome of Test connection, Clear and Disconnect, and
 *  the notice. */
async function askedKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const outcomes: [MockOptions, string, string][] = [
    [{}, "", "good-key"],
    [{}, SERVER, ""],
    [{}, SERVER, "wrong"],
    [{ down: true }, SERVER, "good-key"],
    [{}, SERVER, "good-key"],
  ];
  for (const [opts, address, key] of outcomes) {
    const rig = fakeApi(mockImmich({ albums: [{ id: "a", albumName: "Trip", assets: [] }], ...opts }).fetch);
    await mount(rig);
    await testConnection(address, key);
    for (const s of rig.settingsContributions) keys.add(s.title ?? "");
    rig.askedKeys.forEach((k) => keys.add(k));
    cleanup();
  }

  const denied = fakeApi(mockImmich().fetch);
  denied.allow = false;
  await mount(denied);
  await testConnection(SERVER, "good-key");
  denied.askedKeys.forEach((k) => keys.add(k));
  cleanup();

  const connected = fakeApi(mockImmich().fetch, { [CONNECTION_KEY]: CONN, [SERVER_KEY]: SERVER }, KEY);
  connected.kept = { count: 3, bytes: 3 * GB };
  connected.inUse = 1;
  await mount(connected);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Clear downloaded originals" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Disconnect" })));
  connected.askedKeys.forEach((k) => keys.add(k));
  cleanup();

  const notice = fakeApi(vi.fn(), { [CONNECTION_KEY]: CONN }, KEY);
  activate(notice.api);
  notice.openSource = SOURCE_ID;
  notice.activePhoto = { id: "p", filename: "IMG_0001.HEIC.jpg", sourceKey: "h1" } as CatalogPhoto;
  render(<RenditionNotice />);
  notice.askedKeys.forEach((k) => keys.add(k));
  return keys;
}

describe("Immich Web Folders in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const asked = await askedKeys();
    const written = sourceKeys();
    expect([...asked].filter((k) => k !== manifest.name && !written.has(k)), "asked but not found in the source").toEqual([]);
    const keys = [...new Set([...asked, ...written])].sort();
    for (const code of TRANSLATED) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
    const en = locale("en");
    expect(Object.keys(en).filter((k) => !keys.includes(k)), "en has unused").toEqual([]);
    for (const [k, message] of Object.entries(en)) expect(placeholders(message), `en ${k}`).toEqual(placeholders(k));
  });

  it("draws the section in the language in use, with its plural forms", async () => {
    const fr = locale("fr");
    const rig = fakeApi(mockImmich().fetch, { [CONNECTION_KEY]: CONN, [SERVER_KEY]: SERVER }, KEY, { language: "fr", messages: fr });
    rig.kept = { count: 1, bytes: GB };
    await mount(rig);
    expect(screen.getByLabelText(fr["Server address"] as string)).toBeTruthy();
    expect(screen.getByRole("button", { name: fr["Disconnect"] as string })).toBeTruthy();
    expect(screen.getByText("1 original occupe 1.0 GB sur cet ordinateur.")).toBeTruthy();
    expect(screen.queryByText("Test connection")).toBeNull();
  });

  it("tells the server's refusal in the language in use", async () => {
    const de = locale("de");
    const rig = fakeApi(mockImmich().fetch, {}, {}, { language: "de", messages: de });
    await mount(rig);
    fireEvent.change(screen.getByLabelText(de["Server address"] as string), { target: { value: SERVER } });
    fireEvent.change(screen.getByLabelText(de["API key"] as string), { target: { value: "wrong" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: de["Test connection"] as string })));
    expect(screen.getByRole("alert").textContent).toBe(de["Immich refused the API key. Check it, or create a new one."]);
  });
});
