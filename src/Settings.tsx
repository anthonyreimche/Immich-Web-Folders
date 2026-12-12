// Immich Web Folders — a Safelight extension.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 or later;
// see LICENSE.

// The section in Preferences ▸ Extensions: the server's address and an API
// key, Test connection and Disconnect. Test connection asks Safelight to allow
// the address (the person answers its dialogue), checks the server, the key and
// the account, and only then keeps the connection, which registers the source.
// The key is never shown again once kept, nor logged. Once connected: how much
// space downloaded originals may take, how much they take now, and Clear.

import {
  SOURCE_ID,
  forgetConnection,
  saveConnection,
  savedConnection,
  savedServer,
  type SavedConnection,
} from "./connection";
import type { Translate } from "./i18n";
import { ImmichError, immichClient, normalizeServer, type Account } from "./immich";
import { LIMIT_CHOICES, ORIGINALS_LIMIT_KEY, savedLimitGB, sizeText } from "./originals";
import { React, api } from "./rt";
import { syncSource } from "./source";

type Status = { kind: "idle" } | { kind: "busy" } | { kind: "ok"; text: string } | { kind: "error"; text: string };

const connectedText = (c: SavedConnection, t: Translate) =>
  c.userName
    ? t("Connected as {name} at {server}.", { name: c.userName, server: c.server })
    : t("Connected as your Immich account at {server}.", { server: c.server });

const accountText = (account: Account, t: Translate) =>
  t("Connected as {name} to Immich {version}: {count} albums. Open “Immich” in the Folders panel to see them.", {
    name: account.userName,
    version: account.version,
    count: account.albumCount,
  });

function usageText({ count, bytes }: { count: number; bytes: number }, t: Translate): string {
  if (count === 0) return t("No originals are downloaded yet.");
  return t("{count} originals take {size} on this computer.", { count, size: sizeText(bytes, t) });
}

/** The space downloaded originals may take, the space they take now, and Clear.
 *  Reads only this computer's disk. */
function DownloadedOriginals() {
  const { Field } = api.preferences.fields;
  const { Button, Select, Stack, Text } = api.ui;
  const [limit, setLimit] = React.useState(() => savedLimitGB(api.settings));
  const [usage, setUsage] = React.useState<{ count: number; bytes: number } | null>(null);
  const [cleared, setCleared] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const t = api.i18n.useT();

  const refresh = React.useCallback(async () => {
    setUsage(await api.library.keptOriginals(SOURCE_ID).catch(() => null));
  }, []);
  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const choose = (value: string) => {
    const gb = value === "none" ? null : Number(value);
    setLimit(gb);
    api.settings.set(ORIGINALS_LIMIT_KEY, gb);
    // Registered with the new limit before the space is read again, which then
    // tells the space left once a lower limit has removed what it had to.
    void syncSource(api).then(refresh);
  };

  const clear = async () => {
    const shown = usage ?? { count: 0, bytes: 0 };
    const ok = await api.ui.confirmDialog({
      title: t("Clear downloaded originals?"),
      message: t(
        "Safelight removes the {count} originals it downloaded from Immich ({size}). Your ratings and edits stay. Each downloads again the next time you open or export its photo.",
        { count: shown.count, size: sizeText(shown.bytes, t) },
      ),
      confirmLabel: t("Clear"),
      variant: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const { removed, kept } = await api.library.clearKeptOriginals(SOURCE_ID);
      const done = t("Cleared {count} originals.", { count: removed });
      setCleared(
        kept ? `${done} ${t("{count} in use (open in Develop or being exported) were kept.", { count: kept })}` : done,
      );
    } catch {
      setCleared(t("The downloaded originals couldn't be cleared."));
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  const options = LIMIT_CHOICES.map((gb) =>
    gb === null ? { value: "none", label: t("No limit") } : { value: String(gb), label: `${gb} GB` },
  );
  return (
    <Stack gap={6}>
      <Field
        label={t("Downloaded originals")}
        hint={t(
          "The originals of photos you open or export are kept on this computer, up to this much space. Past it, the ones used longest ago are removed and download again when needed.",
        )}
      >
        <Select
          ariaLabel={t("Downloaded originals")}
          value={limit === null ? "none" : String(limit)}
          options={options}
          onChange={choose}
        />
      </Field>
      {usage && <Text tone="secondary">{usageText(usage, t)}</Text>}
      <div>
        <Button variant="ghost" onClick={() => void clear()} disabled={busy || !usage || usage.count === 0}>
          {t("Clear downloaded originals")}
        </Button>
      </div>
      {cleared && (
        <Text role="status" tone="secondary">
          {cleared}
        </Text>
      )}
    </Stack>
  );
}

export function ImmichSettings() {
  const { Field } = api.preferences.fields;
  const { Button, TextInput, Stack, Row, Text } = api.ui;
  const openSource = api.library.useOpenSource();
  const [server, setServer] = React.useState(() => savedServer(api.settings));
  const [key, setKey] = React.useState("");
  const [conn, setConn] = React.useState<SavedConnection | null>(null);
  const [status, setStatus] = React.useState<Status>({ kind: "idle" });
  const t = api.i18n.useT();

  React.useEffect(() => {
    let current = true;
    void savedConnection(api).then((saved) => {
      if (!current || !saved) return;
      setConn(saved);
      setStatus({ kind: "ok", text: connectedText(saved, t) });
    });
    return () => {
      current = false;
    };
  }, []);

  const testConnection = async () => {
    const address = normalizeServer(server);
    if (!address) {
      setStatus({ kind: "error", text: t("Enter the server's address, such as {example}.", { example: "http://192.168.1.20:2283" }) });
      return;
    }
    const apiKey = key.trim() || (conn?.server === address ? conn.apiKey : "");
    if (!apiKey) {
      setStatus({ kind: "error", text: t("Enter an API key. Create one in Immich under Account Settings ▸ API Keys.") });
      return;
    }
    setStatus({ kind: "busy" });
    if (!(await api.network.requestAccess(address))) {
      setStatus({ kind: "error", text: t("Safelight wasn't allowed to connect to {address}.", { address: new URL(address).origin }) });
      return;
    }
    // A failed test leaves no access behind, except to the saved server, whose
    // source still reads through it.
    const fail = async (text: string) => {
      if (conn?.server !== address) await api.network.revokeAccess(address);
      setStatus({ kind: "error", text });
    };
    try {
      const account = await immichClient((url, init) => api.network.fetch(url, init), { server: address, apiKey }).checkConnection();
      const next: SavedConnection = { server: address, apiKey, userId: account.userId, userName: account.userName };
      try {
        await saveConnection(api, next);
      } catch {
        await fail(t("This computer has no keychain to keep the API key in, so Safelight can't connect."));
        return;
      }
      await syncSource(api);
      setConn(next);
      setServer(address);
      setKey("");
      setStatus({ kind: "ok", text: accountText(account, t) });
    } catch (error) {
      await fail(error instanceof ImmichError ? error.in(t).message : t("Something went wrong testing the connection."));
    }
  };

  const disconnect = async () => {
    const left = conn;
    await forgetConnection(api);
    await syncSource(api);
    setConn(null);
    if (openSource?.id === SOURCE_ID) api.stores.useProjectStore.getState().closeProject();
    if (left) await api.network.revokeAccess(left.server);
    setStatus({
      kind: "ok",
      text: t("Disconnected. Ratings and edits you made in Safelight are kept for when you connect again."),
    });
  };

  return (
    <Stack gap={8}>
      <Field
        label={t("Server address")}
        hint={t(
          "The address you open Immich at, such as {example}. Your albums open as folders; nothing on the server is changed.",
          { example: "http://192.168.1.20:2283" },
        )}
      >
        <TextInput
          aria-label={t("Server address")}
          value={server}
          placeholder="http://192.168.1.20:2283"
          spellCheck={false}
          onChange={setServer}
        />
      </Field>
      <Field
        label={t("API key")}
        hint={t(
          "Create one in Immich under Account Settings ▸ API Keys, with user.read, album.read, asset.read, asset.view and asset.download. Safelight keeps it on this computer.",
        )}
      >
        <TextInput
          aria-label={t("API key")}
          type="password"
          autoComplete="off"
          value={key}
          placeholder={conn ? t("Saved") : ""}
          onChange={setKey}
        />
      </Field>
      <Row gap={6}>
        <Button onClick={() => void testConnection()} disabled={status.kind === "busy"}>
          {status.kind === "busy" ? t("Testing…") : t("Test connection")}
        </Button>
        {conn && (
          <Button variant="ghost" onClick={() => void disconnect()} disabled={status.kind === "busy"}>
            {t("Disconnect")}
          </Button>
        )}
      </Row>
      {status.kind === "ok" && (
        <Text role="status" tone="secondary">
          {status.text}
        </Text>
      )}
      {status.kind === "error" && (
        <Text role="alert" tone="danger">
          {status.text}
        </Text>
      )}
      {conn && <DownloadedOriginals />}
    </Stack>
  );
}
