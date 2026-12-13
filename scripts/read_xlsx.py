"""Đọc mọi file trong input/ (xlsx, xlsm, csv, txt) thành mảng 2 chiều -> build/aoa/*.json cho scripts/ingest.mjs.
Ô ngày đổi sang số ngày Excel (giống cách trình duyệt đọc), để cách tính tháng trên web và trên GitHub Actions giống nhau."""
import csv, datetime as dt, io, json, math, re, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'build' / 'aoa'
OUT.mkdir(parents=True, exist_ok=True)
M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
EPOCH = dt.datetime(1899, 12, 30)

def cell(v):
    if v is None: return None
    if isinstance(v, dt.datetime): return round((v - EPOCH).total_seconds() / 86400, 6)
    if isinstance(v, dt.date): return (dt.datetime(v.year, v.month, v.day) - EPOCH).days
    if isinstance(v, dt.time): return round((v.hour * 3600 + v.minute * 60 + v.second) / 86400, 6)
    if isinstance(v, float):
        if math.isnan(v): return None
        if v.is_integer(): return int(v)
    if isinstance(v, (int, float, str, bool)): return v
    return str(v)

def trim(rows):
    while rows and all(c is None for c in rows[-1]): rows.pop()
    return rows

def read_openpyxl(p):
    import openpyxl
    wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
    out = []
    for ws in wb.worksheets:
        # File export từ Power BI ghi sai vùng dữ liệu (chỉ A1): bỏ qua vùng ghi sẵn, đọc hết các dòng
        try: ws.reset_dimensions()
        except Exception: pass
        out.append({'sheet': ws.title, 'aoa': trim([[cell(v) for v in row] for row in ws.iter_rows(values_only=True)])})
    wb.close()
    return out

def col_index(ref):
    n = 0
    for ch in re.match(r'([A-Z]+)', ref).group(1): n = n * 26 + (ord(ch) - 64)
    return n - 1

def read_tolerant(p):
    """Dự phòng khi openpyxl không đọc được (file export từ Power BI có ô định dạng lạ): đọc thẳng XML."""
    z = zipfile.ZipFile(p)
    ss = []
    if 'xl/sharedStrings.xml' in z.namelist():
        root = ET.fromstring(z.read('xl/sharedStrings.xml'))
        ss = [''.join(t.text or '' for t in si.iter(f'{{{M}}}t')) for si in root.findall(f'{{{M}}}si')]
    names = [s.get('name') for s in ET.fromstring(z.read('xl/workbook.xml')).iter(f'{{{M}}}sheet')]
    files = sorted((n for n in z.namelist() if re.match(r'xl/worksheets/sheet\d+\.xml$', n)), key=lambda n: int(re.search(r'(\d+)\.xml$', n).group(1)))
    out = []
    for i, f in enumerate(files):
        rows = []
        for row in ET.fromstring(z.read(f)).iter(f'{{{M}}}row'):
            cells = {}; pos = 0
            for c in row.findall(f'{{{M}}}c'):
                t = c.get('t'); v = c.find(f'{{{M}}}v')
                if t == 's' and v is not None: val = ss[int(v.text)]
                elif t == 'inlineStr': val = ''.join(x.text or '' for x in c.iter(f'{{{M}}}t'))
                elif v is None: val = None
                elif t in ('str', 'b', 'e'): val = v.text or ''
                else:
                    try: val = float(v.text)
                    except (TypeError, ValueError): val = v.text
                ref = c.get('r')
                cells[col_index(ref) if ref else pos] = cell(val); pos += 1
            rows.append([cells.get(j) for j in range(max(cells) + 1 if cells else 0)])
        out.append({'sheet': names[i] if i < len(names) else f'Sheet{i + 1}', 'aoa': trim(rows)})
    return out

def read_text(p):
    raw = p.read_bytes()
    for enc in ('utf-8-sig', 'utf-16', 'cp1258', 'latin-1'):
        try: txt = raw.decode(enc); break
        except UnicodeDecodeError: continue
    first = txt.split('\n', 1)[0]
    delim = '\t' if '\t' in first else (';' if first.count(';') > first.count(',') else ',')
    rows = [[(c if c != '' else None) for c in r] for r in csv.reader(io.StringIO(txt), delimiter=delim)]
    return [{'sheet': p.stem, 'aoa': trim(rows)}]

files = sorted(p for p in (ROOT / 'input').iterdir() if p.is_file() and not p.name.startswith(('~$', '.')) and p.suffix.lower() in ('.xlsx', '.xlsm', '.xls', '.csv', '.txt', '.tsv'))
for i, p in enumerate(files):
    dest = OUT / f'{i:03d}.json'
    try:
        if p.suffix.lower() in ('.csv', '.txt', '.tsv'): sheets = read_text(p)
        elif p.suffix.lower() == '.xls': raise ValueError('File .xls (Excel 97-2003) chưa đọc được, hãy lưu lại thành .xlsx rồi upload')
        else:
            try: sheets = read_openpyxl(p)
            except Exception:
                sheets = read_tolerant(p); print(f'Đọc {p.name} bằng chế độ dự phòng')
    except Exception as e:
        dest.write_text(json.dumps({'name': p.name, 'error': str(e)[:300]}, ensure_ascii=False))
        print(f'CẢNH BÁO: không đọc được {p.name}: {e}')
        continue
    dest.write_text(json.dumps({'name': p.name, 'sheets': sheets}, ensure_ascii=False))
    print(f'Đọc {p.name}: ' + ', '.join(f"{s['sheet']} ({len(s['aoa'])} dòng)" for s in sheets))
print(f'Tổng cộng {len(files)} file mới.')
