// Gộp file nguồn mới trong input/ (đã được scripts/read_xlsx.py đọc thành build/aoa/*.json) vào kho mã hoá.
// Nhận loại file theo tiêu đề cột: PnL Detail, EDE Input PnL, SaleIn Amount, SaleOut by Segment, TMS Order Detail.
// Dùng: INBOX_KEY=... DATA_KEY=... node scripts/ingest.mjs
import { readFile, readdir, appendFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { loadBundle, saveBundle } from "./vault.mjs";
import { loadNpps } from "./lib.mjs";

const require = createRequire(import.meta.url);
const P = require("../src/parsers.js");
const IK = process.env.INBOX_KEY;
if (!IK) { console.error("Thiếu secret INBOX_KEY."); process.exit(1); }

const dir = "build/aoa";
const files = existsSync(dir) ? (await readdir(dir)).filter((f) => f.endsWith(".json")).sort() : [];
// RESET=1 (Actions → Run workflow → "Xoá kho và nạp lại từ đầu"): bỏ toàn bộ số đã gộp, chỉ giữ file đang có trong input/
const RESET = process.env.RESET === "1";
let { bundle, from } = RESET ? { bundle: {}, from: "reset" } : await loadBundle(IK);
if (RESET) console.log("Đã xoá kho dữ liệu nguồn, nạp lại từ các file trong input/.");
if (from === "inbox") console.log("Chưa có kho input/vault/bundle.enc: lấy số từ src/inbox.sealed làm điểm khởi đầu.");

// Danh sách NPP (mã ↔ DisID) để đọc TMS và ghi chú SaleOut
const npps = [];
if (process.env.DATA_KEY) try { npps.push(...await loadNpps(process.env.DATA_KEY)); } catch { console.warn("Không đọc được danh sách NPP từ data.enc."); }
const nppList = () => { const m = new Map(npps.map((n) => [n.id, n.code]));
  for (const id in (bundle.pnl && bundle.pnl.data) || {}) if (!m.has(id)) m.set(id, bundle.pnl.data[id].code);
  return m; };

// Đọc tất cả sheet; PnL Detail xử lý trước để NPP mới có ngay mã cho TMS
const jobs = [], bad = [];
for (const f of files) {
  const j = JSON.parse(await readFile(`${dir}/${f}`, "utf8"));
  if (j.error) { bad.push(`${j.name}: không đọc được file (${j.error})`); continue; }
  let hit = false;
  for (const s of j.sheets) { const t = P.detect(s.aoa); if (t) { jobs.push({ name: j.name, sheet: s.sheet, t, rows: s.aoa }); hit = true; break; } }
  if (!hit) bad.push(`${j.name}: không phải file nguồn của tool P&L (không thấy tiêu đề cột của PnL Detail, EDE Input PnL, SaleIn Amount, SaleOut by Segment hay TMS), đã bỏ qua`);
}
const ORDER = ["pnl", "gis", "sibuy", "soseg", "tms"];
jobs.sort((a, b) => ORDER.indexOf(a.t.k) - ORDER.indexOf(b.t.k) || a.name.localeCompare(b.name));

const now = new Date(), vn = new Date(+now + 7 * 3600e3), p2 = (n) => String(n).padStart(2, "0");
const at = `${p2(vn.getUTCHours())}:${p2(vn.getUTCMinutes())} ${p2(vn.getUTCDate())}/${p2(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
const ok = [];
for (const j of jobs) {
  try {
    const m = nppList(), code2id = Object.fromEntries([...m].map(([id, code]) => [code, id]));
    const r = P[j.t.k](j.rows, bundle[j.t.k] || null, j.name, j.t.k === "tms" ? code2id : (id) => m.get(id) || id);
    bundle[j.t.k] = r.data;
    ok.push({ at, file: j.name, type: j.t.name, months: r.months, msg: r.msg });
    console.log(`✓ ${j.t.name} · ${j.name}: ${r.msg} · tháng ${r.months.map(P.mLbl).join(", ")}`);
  } catch (e) { bad.push(`${j.name} (${j.t.name}): ${e.message}`); }
}
for (const b of bad) console.warn("⚠ " + b);

const changed = ok.length > 0 || from === "inbox" || RESET;
if (changed) {
  bundle.at = at; bundle.ts = +now;
  bundle.log = [...ok.map((x) => ({ ...x })), ...(bundle.log || [])].slice(0, 40);
  if (RESET) bundle.log = [...ok, { at, file: "", type: "Xoá kho, nạp lại từ đầu", months: [], msg: "" }];
  if (from === "inbox" && !ok.length) bundle.log = [{ at, file: "src/inbox.sealed", type: "Chuyển gói dữ liệu cũ vào kho", months: [], msg: "" }, ...(bundle.log || [])];
  await saveBundle(IK, bundle);
  console.log(`Đã lưu kho dữ liệu mã hoá (${ok.length} file mới).`);
} else console.log("Không có file nguồn mới.");

// Báo cáo ở mục Summary của lượt chạy; lỗi -> lượt chạy báo đỏ, GitHub gửi email cho người upload
const sum = process.env.GITHUB_STEP_SUMMARY;
if (sum) {
  let md = "## Cập nhật dữ liệu P&L\n\n";
  md += ok.length ? "| File | Loại | Tháng | Ghi chú |\n|---|---|---|---|\n" + ok.map((x) => `| ${x.file} | ${x.type} | ${x.months.map(P.mLbl).join(", ")} | ${x.msg} |`).join("\n") + "\n\n" : "Không có file nguồn mới.\n\n";
  if (bad.length) md += "### ⚠ Cần kiểm tra\n\n" + bad.map((b) => "- " + b).join("\n") + "\n";
  await appendFile(sum, md);
}
const out = process.env.GITHUB_OUTPUT;
if (out) await appendFile(out, `alert=${bad.length ? 1 : 0}\nalert_msg=${bad.join(" | ").replace(/[\r\n]+/g, " ").slice(0, 900)}\n`);
