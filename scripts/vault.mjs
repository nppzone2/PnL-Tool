// Kho dữ liệu nguồn đã mã hoá: input/vault/bundle.enc (AES-256-GCM, khoá = SHA-256 của secret INBOX_KEY).
// Lần đầu chưa có kho thì lấy số từ src/inbox.sealed (gói đóng trên web trước đây) làm điểm khởi đầu.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash, webcrypto as crypto } from "node:crypto";

export const VAULT = "input/vault/bundle.enc";
const unb64 = (s) => new Uint8Array(Buffer.from(s, "base64"));
const b64 = (u) => Buffer.from(u).toString("base64");
const aes = (raw, use) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, use);
const vaultKey = (ik) => createHash("sha256").update(ik.trim()).digest();

async function openSealed(ik, file) {
  const sb = JSON.parse(await readFile(file, "utf8"));
  const pk = await crypto.subtle.importKey("pkcs8", unb64(ik.trim()), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]);
  const raw = new Uint8Array(await crypto.subtle.decrypt({ name: "RSA-OAEP" }, pk, unb64(sb.wk)));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(sb.iv) }, await aes(raw, ["decrypt"]), unb64(sb.ct))));
}

// Trả về { bundle, from }: from = "vault" | "inbox" | "empty"
export async function loadBundle(ik) {
  if (existsSync(VAULT)) {
    const v = JSON.parse(await readFile(VAULT, "utf8"));
    const txt = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(v.iv) }, await aes(vaultKey(ik), ["decrypt"]), unb64(v.ct)));
    return { bundle: JSON.parse(txt), from: "vault" };
  }
  if (existsSync("src/inbox.sealed")) return { bundle: await openSealed(ik, "src/inbox.sealed"), from: "inbox" };
  return { bundle: {}, from: "empty" };
}

export async function saveBundle(ik, bundle) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(vaultKey(ik), ["encrypt"]), new TextEncoder().encode(JSON.stringify(bundle))));
  await mkdir("input/vault", { recursive: true });
  await writeFile(VAULT, JSON.stringify({ v: 1, iv: b64(iv), ct: b64(ct) }));
}

export { openSealed };
