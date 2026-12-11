// Build dist/index.html: giải mã dữ liệu nguồn bằng DATA_KEY, ghép với app,
// rồi mã hoá lại toàn bộ code + dữ liệu bằng một khoá ngẫu nhiên (CK).
// CK được "bọc" riêng cho Admin (ADMIN_PASSWORD) và cho từng NPP (NPP_PASSWORD dùng chung, tên đăng nhập là DisID).
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";
import { sha256Hex } from "./lib.mjs";
import { loadBundle } from "./vault.mjs";

const ITER = 310000;
const need = (k) => {
  const v = process.env[k];
  if (!v) { console.error(`Thiếu biến môi trường / GitHub secret: ${k}`); process.exit(1); }
  return v;
};
const DATA_KEY = need("DATA_KEY"), ADMIN = need("ADMIN_PASSWORD"), NPP = need("NPP_PASSWORD");
// Tên đăng nhập: admin cho Admin; DisID cho từng NPP. Tên được mã hoá cùng khoá nên không thể bỏ qua.
const ADMIN_USER = (process.env.ADMIN_USER || "admin").trim().toLowerCase();
if (ADMIN === NPP) { console.error("ADMIN_PASSWORD không được trùng NPP_PASSWORD."); process.exit(1); }

const b64 = (u) => Buffer.from(u).toString("base64");
const unb64 = (s) => new Uint8Array(Buffer.from(s, "base64"));
const enc = new TextEncoder(), dec = new TextDecoder();

async function aesKey(raw, usage) { return crypto.subtle.importKey("raw", raw, "AES-GCM", false, usage); }

// 1. Giải mã dữ liệu nguồn
const sealedData = JSON.parse(await readFile("src/data.enc", "utf8"));
let data;
try {
  const k = await aesKey(unb64(DATA_KEY), ["decrypt"]);
  data = dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(sealedData.iv) }, k, unb64(sealedData.ct)));
} catch { console.error("DATA_KEY không đúng: không giải mã được src/data.enc"); process.exit(1); }

const [style, body, parsers, appMain, shell] = await Promise.all(
  ["src/style.html", "src/body.html", "src/parsers.js", "src/app.js", "src/shell.html"].map((f) => readFile(f, "utf8")));
const app = parsers + "\n" + appMain;

// 1b. Sổ TSCĐ để tính khấu hao (src/fa.enc, mã hoá bằng cùng DATA_KEY); chưa có thì để rỗng
let faJson = "[]";
if (existsSync("src/fa.enc")) {
  const fs = JSON.parse(await readFile("src/fa.enc", "utf8"));
  const kf = await aesKey(unb64(DATA_KEY), ["decrypt"]);
  faJson = dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(fs.iv) }, kf, unb64(fs.ct)));
}

// 1c. Kho dữ liệu nguồn (input/vault/bundle.enc: PnL Detail, EDE Input, SaleIn, SaleOut by Segment, TMS), do GitHub Actions
// gộp từ file upload vào input/. Chưa có kho thì dùng src/inbox.sealed. Giải mã bằng secret INBOX_KEY rồi nhúng vào trang đã mã hoá.
let bundleJson = "null";
if (!process.env.INBOX_KEY) console.warn("Cảnh báo: thiếu secret INBOX_KEY, bản build chưa có dữ liệu EDE / SaleOut.");
else {
  try {
    const { bundle, from } = await loadBundle(process.env.INBOX_KEY);
    if (from !== "empty") { bundleJson = JSON.stringify(bundle); console.log(`Đã nhúng dữ liệu nguồn (${from === "vault" ? "kho input/vault" : "src/inbox.sealed"}, cập nhật lúc ${bundle.at || "?"}).`); }
  } catch (e) { console.error("INBOX_KEY không giải mã được kho dữ liệu: " + e.message); process.exit(1); }
}

// 1d. Giá mẫu T9 (giá NPP nhập tháng 9, src/t9.sealed) mã hoá cùng cách với inbox.sealed
let tplJson = "null";
if (existsSync("src/t9.sealed") && process.env.INBOX_KEY) {
  try {
    const sb = JSON.parse(await readFile("src/t9.sealed", "utf8"));
    const pk = await crypto.subtle.importKey("pkcs8", unb64(process.env.INBOX_KEY.trim()), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]);
    const raw = new Uint8Array(await crypto.subtle.decrypt({ name: "RSA-OAEP" }, pk, unb64(sb.wk)));
    tplJson = dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(sb.iv) }, await aesKey(raw, ["decrypt"]), unb64(sb.ct)));
    JSON.parse(tplJson);
  } catch (e) { console.error("Không giải mã được src/t9.sealed: " + e.message); process.exit(1); }
}

// 2. Mã hoá payload (dữ liệu + app) bằng CK
const ck = crypto.getRandomValues(new Uint8Array(32));
const iv = crypto.getRandomValues(new Uint8Array(12));
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(ck, ["encrypt"]), enc.encode(data + "\nconst FA_DATA=" + faJson + ";\nconst BUNDLE=" + bundleJson + ";\nconst TPL_T9=" + tplJson + ";\nconst INBOX_PUB=" + (await readFile("scripts/inbox-public.json", "utf8")).trim() + ";\nconst API_URL=" + JSON.stringify(process.env.API_URL || "") + ";\n" + app)));

// 3. Bọc CK theo từng quyền
async function wrap(pw, role, user) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), wiv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
  const kek = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base,
    { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const w = await crypto.subtle.encrypt({ name: "AES-GCM", iv: wiv }, kek, enc.encode(JSON.stringify({ role, user, ck: b64(ck) })));
  return { h: sha256Hex(user), salt: b64(salt), iv: b64(wiv), ct: b64(new Uint8Array(w)) };
}
const npps = [...data.matchAll(/\{"code":"([^"]+)","id":"(\d+)"/g)].map((m) => ({ code: m[1], id: m[2] }));
if (!npps.length) { console.error("Không đọc được danh sách NPP từ dữ liệu."); process.exit(1); }
const keys = [await wrap(ADMIN, "admin", ADMIN_USER)];
for (const n of npps) keys.push(await wrap(NPP, "npp", n.id));
console.log(`Đã tạo ${npps.length} tài khoản NPP (tên đăng nhập = DisID).`);
const sealed = JSON.stringify({ iter: ITER, iv: b64(iv), ct: b64(ct), keys });

const html = shell.replace("{{STYLE}}", () => style).replace("{{BODY}}", () => body).replace("{{SEALED}}", () => sealed);
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", html);
await writeFile("dist/.nojekyll", "");
console.log(`dist/index.html: ${(html.length / 1024).toFixed(0)} KB`);
