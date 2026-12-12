// Immich Web Folders — a Safelight extension.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 or later;
// see LICENSE.

// A notice over the Develop canvas, shown the first times a photo Safelight can't
// open (a HEIC, say) is open in Develop: what is edited there is Immich's JPEG
// rendering of it, not the original file. "Got it" puts it away for that photo
// for good. It reads only the catalogue and this extension's settings.

import { SOURCE_ID } from "./connection";
import { renderedFrom } from "./formats";
import { React, api } from "./rt";

/** The settings key: the Immich ids of the photos the notice was dismissed for. */
export const NOTICES_SEEN_KEY = "renditionNoticesSeen";

/** How many dismissals are remembered; past it the oldest are let go. */
const SEEN_KEPT = 2000;

function seenList(): string[] {
  const value = api.settings.get<unknown>(NOTICES_SEEN_KEY, []);
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function RenditionNotice() {
  const { CanvasNotice } = api.components;
  const open = api.library.useOpenSource();
  const photo = api.catalog.useActivePhoto();
  const [seen, setSeen] = React.useState(() => new Set(seenList()));
  const t = api.i18n.useT();

  const key = photo?.sourceKey;
  const rendition = open?.id === SOURCE_ID && photo ? renderedFrom(photo.filename) : null;
  if (!rendition || key === undefined || seen.has(key)) return null;

  const dismiss = () => {
    const next = [...seenList().filter((k) => k !== key), key].slice(-SEEN_KEPT);
    api.settings.set(NOTICES_SEEN_KEY, next);
    setSeen(new Set(next));
  };

  return (
    <CanvasNotice actions={[{ label: t("Got it"), run: dismiss }]}>
      {t(
        "You're editing Immich's rendering of {original}, not the original file: Safelight can't open {format} files yet. Edits and exports start from this JPEG.",
        { original: rendition.original, format: rendition.format },
      )}
    </CanvasNotice>
  );
}
