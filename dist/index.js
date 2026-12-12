//#region src/connection.ts
var e = "immich-web-folders", t = `${e}.immich`, n = "server", r = "connection", i = "api-key";
function a(e) {
	let t = e.get(n, "");
	return typeof t == "string" ? t : "";
}
function o(e) {
	let t = e.get(r, null);
	if (typeof t != "object" || !t) return null;
	let { server: n, userId: i, userName: a } = t;
	return typeof n != "string" || typeof i != "string" || !n || !i ? null : {
		server: n,
		userId: i,
		userName: typeof a == "string" ? a : ""
	};
}
async function s({ settings: e, secrets: t }) {
	let n = o(e);
	if (!n) return null;
	let r = await t.get(i).catch(() => null);
	return r ? {
		...n,
		apiKey: r
	} : null;
}
async function c({ settings: e, secrets: t }, a) {
	await t.set(i, a.apiKey), e.set(n, a.server), e.set(r, {
		server: a.server,
		userId: a.userId,
		userName: a.userName
	});
}
async function l({ settings: e, secrets: t }) {
	e.set(r, null), await t.delete(i).catch(() => {});
}
async function u({ settings: e, secrets: t }) {
	let n = e.get(r, null);
	if (typeof n != "object" || !n || !("apiKey" in n)) return;
	let { apiKey: a, ...o } = n;
	if (typeof a == "string" && a) try {
		await t.set(i, a);
	} catch {
		return;
	}
	e.set(r, o);
}
var d = (e) => `${e.server}#${e.userId}`, f = {
	"Connected as {name} to Immich {version}: {count} albums. Open “Immich” in the Folders panel to see them.": {
		one: "Connected as {name} to Immich {version}: {count} album. Open “Immich” in the Folders panel to see them.",
		other: "Connected as {name} to Immich {version}: {count} albums. Open “Immich” in the Folders panel to see them."
	},
	"{count} originals take {size} on this computer.": {
		one: "{count} original takes {size} on this computer.",
		other: "{count} originals take {size} on this computer."
	},
	"{count} bytes": {
		one: "{count} byte",
		other: "{count} bytes"
	},
	"Safelight removes the {count} originals it downloaded from Immich ({size}). Your ratings and edits stay. Each downloads again the next time you open or export its photo.": {
		one: "Safelight removes the {count} original it downloaded from Immich ({size}). Your ratings and edits stay. Each downloads again the next time you open or export its photo.",
		other: "Safelight removes the {count} originals it downloaded from Immich ({size}). Your ratings and edits stay. Each downloads again the next time you open or export its photo."
	},
	"Cleared {count} originals.": {
		one: "Cleared {count} original.",
		other: "Cleared {count} originals."
	},
	"{count} in use (open in Develop or being exported) were kept.": {
		one: "{count} in use (open in Develop or being exported) was kept.",
		other: "{count} in use (open in Develop or being exported) were kept."
	}
};
//#endregion
//#region src/i18n.ts
function p(e, t, n) {
	let r = t?.count;
	return (typeof e == "string" ? e : typeof r == "number" ? e[new Intl.PluralRules(n).select(r)] ?? e.other : e.other).replace(/\{(\w+)\}/g, (e, n) => t?.[n] === void 0 ? e : String(t[n]));
}
var m = f, h = (e, t) => p(m[e] ?? e, t, "en"), g = 1024 ** 3, _ = "originalsLimitGB", v = [
	2,
	5,
	10,
	25,
	50,
	100,
	null
];
function y(e) {
	let t = e.get(_, 10);
	return t === null || typeof t == "number" && v.includes(t) ? t : 10;
}
function b(e) {
	let t = y(e);
	return t === null ? null : t * g;
}
function x(e, t = h) {
	if (e < 1024) return t("{count} bytes", { count: e });
	let n = [
		"KB",
		"MB",
		"GB",
		"TB"
	], r = e / 1024, i = 0;
	for (; r >= 1024 && i < n.length - 1;) r /= 1024, i++;
	return `${r < 10 ? r.toFixed(1) : Math.round(r)} ${n[i]}`;
}
//#endregion
//#region src/formats.ts
var S = /* @__PURE__ */ new Set(/* @__PURE__ */ "jpg.jpeg.png.webp.avif.tif.tiff.ppm.pgm.pbm.pnm.nef.nrw.cr2.cr3.crw.arw.srf.sr2.dng.orf.raf.pef.srw.rw2.iiq.3fr.fff.kdc.dcr.mos.mrw.erf.x3f.rwl.gpr.mef.raw.mdc".split(".")), C = (e) => {
	let t = e.lastIndexOf(".");
	return t > 0 && t < e.length - 1 ? e.slice(t + 1) : null;
};
function w(e) {
	let t = C(e);
	return t && !S.has(t.toLowerCase()) ? `${e}.jpg` : null;
}
var T = / \([A-Za-z0-9._-]{1,8}\)$/;
function E(e) {
	if (!/\.jpg$/i.test(e)) return null;
	let t = e.slice(0, -4).replace(T, ""), n = C(t);
	return n && w(t) ? {
		original: t,
		format: n.toUpperCase()
	} : null;
}
//#endregion
//#region src/rt.ts
var D, O;
function k(e) {
	O = e, D = e.react;
}
//#endregion
//#region src/RenditionNotice.tsx
var A = "renditionNoticesSeen";
function j() {
	let e = O.settings.get(A, []);
	return Array.isArray(e) ? e.filter((e) => typeof e == "string") : [];
}
function M() {
	let { CanvasNotice: e } = O.components, t = O.library.useOpenSource(), n = O.catalog.useActivePhoto(), [r, i] = D.useState(() => new Set(j())), a = O.i18n.useT(), o = n?.sourceKey, s = t?.id === "immich-web-folders.immich" && n ? E(n.filename) : null;
	return !s || o === void 0 || r.has(o) ? null : /* @__PURE__ */ D.createElement(e, { actions: [{
		label: a("Got it"),
		run: () => {
			let e = [...j().filter((e) => e !== o), o].slice(-2e3);
			O.settings.set(A, e), i(new Set(e));
		}
	}] }, a("You're editing Immich's rendering of {original}, not the original file: Safelight can't open {format} files yet. Edits and exports start from this JPEG.", {
		original: s.original,
		format: s.format
	}));
}
//#endregion
//#region src/immich.ts
var N = class e extends Error {
	key;
	values;
	status;
	constructor(e, t, n, r = h) {
		super(r(e, t)), this.key = e, this.values = t, this.status = n, this.name = "ImmichError";
	}
	in(t) {
		return new e(this.key, this.values, this.status, t);
	}
}, P = 2e4, F = 3e4, I = 3e5, L = 1e3, R = 500;
function z(e) {
	let t = e.trim();
	if (!t) return null;
	let n = /^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `http://${t}`, r;
	try {
		r = new URL(n);
	} catch {
		return null;
	}
	if (r.protocol !== "http:" && r.protocol !== "https:" || r.username || r.password || !r.hostname) return null;
	let i = r.pathname.replace(/\/+$/, "").replace(/\/api$/i, "");
	return `${r.origin}${i}`;
}
function ee(e) {
	return e ? Math.min(18e5, 6e4 + Math.ceil(e / 524288) * 1e3) : 6e5;
}
function B(e, t) {
	return e instanceof N ? e : e instanceof DOMException && e.name === "AbortError" ? new N("Stopped.") : e instanceof DOMException && e.name === "TimeoutError" ? new N("The server at {server} didn't answer in time.", { server: t }) : new N("Couldn't reach the server at {server} ({reason}). Check the address and that the server is running.", {
		server: t,
		reason: e instanceof Error ? e.message : String(e)
	});
}
function V(e) {
	return e === 401 ? new N("Immich refused the API key. Check it, or create a new one.", void 0, e) : e === 403 ? new N("The API key is missing a permission Safelight needs: user.read, album.read, asset.read, asset.view and asset.download.", void 0, e) : new N("The server answered with an error ({status}).", { status: e }, e);
}
var H = () => new N("That address answered, but not as an Immich server. Check the address and port (Immich uses 2283 unless set otherwise).");
function U(e, t) {
	let n = (e) => `${t.server}/api${e}`, r = { "x-api-key": t.apiKey };
	async function i(r, i) {
		try {
			return await e(n(r), i);
		} catch (e) {
			throw B(e, t.server);
		}
	}
	async function a(e, t = {}) {
		let n = await i(e, {
			timeoutMs: P,
			...t,
			headers: {
				...r,
				accept: "application/json",
				...t.headers
			}
		});
		if (!n.ok) throw V(n.status);
		try {
			return await n.json();
		} catch {
			throw H();
		}
	}
	async function o(e) {
		let t = await a("/albums", { signal: e }), n = await a("/albums?shared=true", { signal: e }).catch((e) => {
			if (e instanceof N && e.status === 400) return [];
			throw e;
		}), r = /* @__PURE__ */ new Set();
		return [...t, ...n].filter((e) => !r.has(e.id) && r.add(e.id));
	}
	async function s(e, t) {
		let n = [], r = { page: 1 };
		try {
			for (let i = 0; r && i < R; i++) {
				let i = {
					albumIds: [e],
					withExif: !0,
					size: L,
					...r
				}, o = await a("/search/metadata", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify(i),
					signal: t
				});
				n.push(...o.assets.items);
				let { nextPage: s, nextCursor: c } = o.assets;
				r = s ? { page: Number(s) } : c ? { cursor: c } : null;
			}
			return n;
		} catch (r) {
			if (!(r instanceof N) || r.status !== 400 || n.length > 0) throw r;
			return (await a(`/albums/${encodeURIComponent(e)}`, { signal: t })).assets ?? [];
		}
	}
	return {
		async checkConnection(e) {
			let t = await i("/server/ping", {
				timeoutMs: P,
				signal: e
			});
			if ((t.ok ? await t.json().catch(() => null) : null)?.res !== "pong") throw H();
			let n = await a("/server/version", { signal: e }), r = await a("/users/me", { signal: e }), s = await o(e);
			return {
				userId: r.id,
				userName: r.name,
				version: `${n.major}.${n.minor}.${n.patch}`,
				albumCount: s.length
			};
		},
		albums: o,
		albumAssets: s,
		async preview(e, t, n) {
			let a = await i(`/assets/${encodeURIComponent(e)}/thumbnail?size=${t <= 250 ? "thumbnail" : "preview"}`, {
				headers: r,
				timeoutMs: F,
				signal: n
			});
			if (!a.ok) throw V(a.status);
			return a.blob();
		},
		async rendition(e, t) {
			let n = (n) => i(`/assets/${encodeURIComponent(e)}/thumbnail?size=${n}`, {
				headers: r,
				timeoutMs: I,
				signal: t
			}), a = await n("fullsize");
			if (a.status === 400 && (a = await n("preview")), !a.ok) throw V(a.status);
			return a.blob();
		},
		async original(e, t, n) {
			let a = await i(`/assets/${encodeURIComponent(e)}/original`, {
				headers: r,
				timeoutMs: ee(t),
				signal: n
			});
			if (!a.ok) throw V(a.status);
			return a.blob();
		}
	};
}
function W(e) {
	return Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0));
}
var G = (e) => typeof e == "number" && Number.isFinite(e) ? e : void 0, K = (e) => typeof e == "string" && e.trim() ? e : void 0, q = (e) => {
	let t = typeof e == "string" ? Date.parse(e) : NaN;
	return Number.isFinite(t) ? t : void 0;
};
function J(e) {
	let t = q(e);
	if (t === void 0) return;
	let n = new Date(t), r = (e) => String(e).padStart(2, "0");
	return `${n.getUTCFullYear()}:${r(n.getUTCMonth() + 1)}:${r(n.getUTCDate())} ${r(n.getUTCHours())}:${r(n.getUTCMinutes())}:${r(n.getUTCSeconds())}`;
}
function Y(e) {
	if (e.type && e.type !== "IMAGE" || e.isTrashed) return null;
	let t = e.exifInfo ?? {}, n = Number(t.orientation), r = {}, i = (e, t) => {
		t !== void 0 && (r[e] = t);
	};
	i("cameraMake", K(t.make)), i("cameraModel", K(t.model)), i("lens", K(t.lensModel)), i("aperture", G(t.fNumber)), i("focalLength", G(t.focalLength)), i("iso", G(t.iso)), i("shutterSpeed", K(t.exposureTime)), i("dateTimeOriginal", J(e.localDateTime)), i("orientation", Number.isInteger(n) && n >= 1 && n <= 8 ? n : void 0), i("gpsLatitude", G(t.latitude)), i("gpsLongitude", G(t.longitude)), i("imageDescription", K(t.description));
	let a = r.orientation !== void 0 && r.orientation >= 5, [o, s] = G(e.width) && G(e.height) ? [G(e.width), G(e.height)] : a ? [G(t.exifImageHeight), G(t.exifImageWidth)] : [G(t.exifImageWidth), G(t.exifImageHeight)], c = w(e.originalFileName);
	return c ? (delete r.orientation, {
		key: e.id,
		name: c,
		mimeType: "image/jpeg",
		...W({
			modified: q(e.fileModifiedAt),
			taken: q(t.dateTimeOriginal) ?? q(e.fileCreatedAt),
			width: o,
			height: s,
			rating: G(t.rating)
		}),
		exif: r
	}) : {
		key: e.id,
		name: e.originalFileName,
		...W({
			size: G(t.fileSizeInByte),
			modified: q(e.fileModifiedAt),
			taken: q(t.dateTimeOriginal) ?? q(e.fileCreatedAt),
			width: o,
			height: s,
			mimeType: K(e.originalMimeType),
			rating: G(t.rating)
		}),
		exif: r
	};
}
//#endregion
//#region src/source.ts
var X = 4;
async function Z(e, t, n) {
	let r = Array(e.length), i = 0, a = Array.from({ length: Math.min(t, e.length) }, async () => {
		for (; i < e.length;) {
			let t = i++;
			r[t] = await n(e[t]);
		}
	});
	return await Promise.all(a), r;
}
function Q(e, n, r, i = h) {
	let a = U(e, n), o = (e) => e.catch((e) => {
		throw e instanceof N ? e.in(i) : e;
	});
	return {
		id: t,
		name: "Immich",
		library: d(n),
		keptOriginalsLimit: r,
		list: ({ signal: e }) => o(s(e)),
		readPreview: (e, { maxEdge: t, signal: n }) => o(a.preview(e.key, t, n)),
		readOriginal: (e, { signal: t }) => o(E(e.name) ? a.rendition(e.key, t) : a.original(e.key, e.size, t))
	};
	async function s(e) {
		return { folders: await Z(await a.albums(e), X, async (t) => ({
			name: t.albumName,
			key: t.id,
			items: (await a.albumAssets(t.id, e)).flatMap((e) => Y(e) ?? [])
		})) };
	}
}
async function $(e) {
	let n = await s(e);
	n ? e.library.registerSource(Q((t, n) => e.network.fetch(t, n), n, b(e.settings), (t, n) => e.i18n.t(t, n))) : e.library.unregisterSource(t);
}
//#endregion
//#region src/Settings.tsx
var te = (e, t) => e.userName ? t("Connected as {name} at {server}.", {
	name: e.userName,
	server: e.server
}) : t("Connected as your Immich account at {server}.", { server: e.server }), ne = (e, t) => t("Connected as {name} to Immich {version}: {count} albums. Open “Immich” in the Folders panel to see them.", {
	name: e.userName,
	version: e.version,
	count: e.albumCount
});
function re({ count: e, bytes: t }, n) {
	return e === 0 ? n("No originals are downloaded yet.") : n("{count} originals take {size} on this computer.", {
		count: e,
		size: x(t, n)
	});
}
function ie() {
	let { Field: e } = O.preferences.fields, { Button: n, Select: r, Stack: i, Text: a } = O.ui, [o, s] = D.useState(() => y(O.settings)), [c, l] = D.useState(null), [u, d] = D.useState(null), [f, p] = D.useState(!1), m = O.i18n.useT(), h = D.useCallback(async () => {
		l(await O.library.keptOriginals(t).catch(() => null));
	}, []);
	D.useEffect(() => {
		h();
	}, [h]);
	let g = (e) => {
		let t = e === "none" ? null : Number(e);
		s(t), O.settings.set(_, t), $(O).then(h);
	}, b = async () => {
		let e = c ?? {
			count: 0,
			bytes: 0
		};
		if (await O.ui.confirmDialog({
			title: m("Clear downloaded originals?"),
			message: m("Safelight removes the {count} originals it downloaded from Immich ({size}). Your ratings and edits stay. Each downloads again the next time you open or export its photo.", {
				count: e.count,
				size: x(e.bytes, m)
			}),
			confirmLabel: m("Clear"),
			variant: "danger"
		})) {
			p(!0);
			try {
				let { removed: e, kept: n } = await O.library.clearKeptOriginals(t), r = m("Cleared {count} originals.", { count: e });
				d(n ? `${r} ${m("{count} in use (open in Develop or being exported) were kept.", { count: n })}` : r);
			} catch {
				d(m("The downloaded originals couldn't be cleared."));
			} finally {
				p(!1), await h();
			}
		}
	}, S = v.map((e) => e === null ? {
		value: "none",
		label: m("No limit")
	} : {
		value: String(e),
		label: `${e} GB`
	});
	return /* @__PURE__ */ D.createElement(i, { gap: 6 }, /* @__PURE__ */ D.createElement(e, {
		label: m("Downloaded originals"),
		hint: m("The originals of photos you open or export are kept on this computer, up to this much space. Past it, the ones used longest ago are removed and download again when needed.")
	}, /* @__PURE__ */ D.createElement(r, {
		ariaLabel: m("Downloaded originals"),
		value: o === null ? "none" : String(o),
		options: S,
		onChange: g
	})), c && /* @__PURE__ */ D.createElement(a, { tone: "secondary" }, re(c, m)), /* @__PURE__ */ D.createElement("div", null, /* @__PURE__ */ D.createElement(n, {
		variant: "ghost",
		onClick: () => void b(),
		disabled: f || !c || c.count === 0
	}, m("Clear downloaded originals"))), u && /* @__PURE__ */ D.createElement(a, {
		role: "status",
		tone: "secondary"
	}, u));
}
function ae() {
	let { Field: e } = O.preferences.fields, { Button: t, TextInput: n, Stack: r, Row: i, Text: o } = O.ui, u = O.library.useOpenSource(), [d, f] = D.useState(() => a(O.settings)), [p, m] = D.useState(""), [h, g] = D.useState(null), [_, v] = D.useState({ kind: "idle" }), y = O.i18n.useT();
	D.useEffect(() => {
		let e = !0;
		return s(O).then((t) => {
			e && t && (g(t), v({
				kind: "ok",
				text: te(t, y)
			}));
		}), () => {
			e = !1;
		};
	}, []);
	let b = async () => {
		let e = z(d);
		if (!e) {
			v({
				kind: "error",
				text: y("Enter the server's address, such as {example}.", { example: "http://192.168.1.20:2283" })
			});
			return;
		}
		let t = p.trim() || (h?.server === e ? h.apiKey : "");
		if (!t) {
			v({
				kind: "error",
				text: y("Enter an API key. Create one in Immich under Account Settings ▸ API Keys.")
			});
			return;
		}
		if (v({ kind: "busy" }), !await O.network.requestAccess(e)) {
			v({
				kind: "error",
				text: y("Safelight wasn't allowed to connect to {address}.", { address: new URL(e).origin })
			});
			return;
		}
		let n = async (t) => {
			h?.server !== e && await O.network.revokeAccess(e), v({
				kind: "error",
				text: t
			});
		};
		try {
			let r = await U((e, t) => O.network.fetch(e, t), {
				server: e,
				apiKey: t
			}).checkConnection(), i = {
				server: e,
				apiKey: t,
				userId: r.userId,
				userName: r.userName
			};
			try {
				await c(O, i);
			} catch {
				await n(y("This computer has no keychain to keep the API key in, so Safelight can't connect."));
				return;
			}
			await $(O), g(i), f(e), m(""), v({
				kind: "ok",
				text: ne(r, y)
			});
		} catch (e) {
			await n(e instanceof N ? e.in(y).message : y("Something went wrong testing the connection."));
		}
	}, x = async () => {
		let e = h;
		await l(O), await $(O), g(null), u?.id === "immich-web-folders.immich" && O.stores.useProjectStore.getState().closeProject(), e && await O.network.revokeAccess(e.server), v({
			kind: "ok",
			text: y("Disconnected. Ratings and edits you made in Safelight are kept for when you connect again.")
		});
	};
	return /* @__PURE__ */ D.createElement(r, { gap: 8 }, /* @__PURE__ */ D.createElement(e, {
		label: y("Server address"),
		hint: y("The address you open Immich at, such as {example}. Your albums open as folders; nothing on the server is changed.", { example: "http://192.168.1.20:2283" })
	}, /* @__PURE__ */ D.createElement(n, {
		"aria-label": y("Server address"),
		value: d,
		placeholder: "http://192.168.1.20:2283",
		spellCheck: !1,
		onChange: f
	})), /* @__PURE__ */ D.createElement(e, {
		label: y("API key"),
		hint: y("Create one in Immich under Account Settings ▸ API Keys, with user.read, album.read, asset.read, asset.view and asset.download. Safelight keeps it on this computer.")
	}, /* @__PURE__ */ D.createElement(n, {
		"aria-label": y("API key"),
		type: "password",
		autoComplete: "off",
		value: p,
		placeholder: h ? y("Saved") : "",
		onChange: m
	})), /* @__PURE__ */ D.createElement(i, { gap: 6 }, /* @__PURE__ */ D.createElement(t, {
		onClick: () => void b(),
		disabled: _.kind === "busy"
	}, _.kind === "busy" ? y("Testing…") : y("Test connection")), h && /* @__PURE__ */ D.createElement(t, {
		variant: "ghost",
		onClick: () => void x(),
		disabled: _.kind === "busy"
	}, y("Disconnect"))), _.kind === "ok" && /* @__PURE__ */ D.createElement(o, {
		role: "status",
		tone: "secondary"
	}, _.text), _.kind === "error" && /* @__PURE__ */ D.createElement(o, {
		role: "alert",
		tone: "danger"
	}, _.text), h && /* @__PURE__ */ D.createElement(ie, null));
}
//#endregion
//#region src/index.tsx
function oe(t) {
	k(t), t.registerSettings({
		title: "Immich Web Folders",
		component: ae,
		fields: [],
		keywords: [
			"Immich",
			"API key",
			"server",
			"web folders",
			"albums"
		]
	}), t.registerSlot({
		id: `${e}.rendition-notice`,
		slot: "develop-canvas-overlay",
		component: M
	}), u(t).then(() => $(t)), t.settings.onChange((e) => {
		(e === "connection" || e === "originalsLimitGB") && $(t);
	});
}
//#endregion
export { oe as activate };

//# sourceMappingURL=index.js.map