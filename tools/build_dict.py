#!/usr/bin/env python3
"""Dựng dữ liệu cho Tilo Dictionary -> thư mục dict/ (các file JSON nhỏ, trình duyệt tải theo nhu cầu).

Nguồn:
  1) Kho từ vựng TOCFL của chính trang (data.js + data-pro.js)  -> nghĩa tiếng Việt, ví dụ, cấp độ TOCFL
  2) 教育部重編國語辭典修訂本 (g0v/moedict-data, dict-revised.json.xz) -> định nghĩa tiếng Trung, loại từ, zhuyin, bộ thủ
  3) CC-CEDICT (npm cc-cedict) -> nghĩa tiếng Anh, chữ giản thể

Cách chạy:
  python3 tools/build_dict.py --moe path/rev.json --cedict path/dictionary.json
(--moe là file dict-revised.json đã giải nén; --cedict là data/dictionary.json của gói npm cc-cedict)
"""
import argparse, collections, json, os, re, sys, unicodedata, importlib.util

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'dict')

sp = importlib.util.spec_from_file_location('dt', os.path.join(ROOT, 'tools', 'data_tool.py'))
dt = importlib.util.module_from_spec(sp); sp.loader.exec_module(dt)


def hb(ch, bits):
    """Băm ký tự đầu -> số nhóm (phải trùng với hàm bucket() trong dict.js)."""
    return ((ord(ch) * 0x9E3779B1) & 0xFFFFFFFF) >> (32 - bits)


def dump(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def write(rel, o):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(dump(o))


# ---------- pinyin ----------
TONE = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ',
        'A': 'ĀÁǍÀ', 'E': 'ĒÉĚÈ', 'I': 'ĪÍǏÌ', 'O': 'ŌÓǑÒ', 'U': 'ŪÚǓÙ', 'Ü': 'ǕǗǙǛ'}


def syl_marked(s):
    m = re.match(r'^([A-Za-züÜ:]+?)([1-5])$', s)
    if not m: return s
    base, t = m.group(1).replace('u:', 'ü').replace('U:', 'Ü'), int(m.group(2))
    if t == 5: return base
    low = base.lower()
    i = -1
    if 'a' in low: i = low.index('a')
    elif 'e' in low: i = low.index('e')
    elif 'ou' in low: i = low.index('o')
    else:
        for j in range(len(base) - 1, -1, -1):
            if low[j] in 'aeiouü': i = j; break
    if i < 0: return base
    return base[:i] + TONE[base[i]][t - 1] + base[i + 1:]


def cedict_py(s): return ' '.join(syl_marked(x) for x in s.split(' '))


def pkey(s):
    s = unicodedata.normalize('NFD', s.replace('ü', 'u').replace('Ü', 'U'))
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z]', '', s.lower())


def pnorm(s):
    """So sánh pinyin bỏ khoảng trắng; ŏ/ĕ/ĭ/ŭ (dấu breve) coi như ǒ/ě/ǐ/ǔ."""
    s = unicodedata.normalize('NFD', s).replace('\u0306', '\u030c')
    return re.sub(r'\s+', '', unicodedata.normalize('NFC', s)).lower()


def vnorm(s):
    s = s.replace('đ', 'd').replace('Đ', 'D')
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'\s+', ' ', s.lower()).strip()


# ---------- loại từ ----------
OWN_POS = {'N': 'n', 'V': 'v', 'Vi': 'v', 'Vst': 'v', 'VA': 'v', 'V-sep': 'v', 'Vp': 'v', 'Vpt': 'v', 'Vaux': 'v',
           'Vp-sep': 'v', 'VA-sep': 'v', 'Vs': 'a', 'Vs-attr': 'a', 'Vs-pred': 'a', 'Vs-sep': 'a', 'VS': 'a',
           'Adv': 'adv', 'M': 'm', 'Prep': 'prep', 'Conj': 'conj', 'Ptc': 'ptc', 'P': 'ptc', 'Pron': 'pron',
           'Det': 'o'}
MOE_POS = {'名': 'n', '動': 'v', '形': 'a', '副': 'adv', '助': 'ptc', '連': 'conj', '代': 'pron', '介': 'prep',
           '量': 'm', '擬': 'o', '歎': 'o', '嘆': 'o', '綴': 'o'}


def own_pos(wt):
    out = []
    for c in re.findall(r'([A-Za-z\-]+)\s*\(', wt or ''):
        g = OWN_POS.get(c, 'o')
        if g not in out: out.append(g)
        if c == 'VS' and 'v' not in out: out.append('v')
    return out


def moe_pos(t):
    out = []
    for c in re.split(r'[、,，]', t or ''):
        g = MOE_POS.get(c.strip())
        if g and g not in out: out.append(g)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--moe', required=True)
    ap.add_argument('--cedict', required=True)
    a = ap.parse_args()

    ents = {}  # traditional -> entry

    def E(t):
        e = ents.get(t)
        if e is None:
            e = ents[t] = {'t': t, 'p': [], 'o': [], 'e': [], 'm': []}
        return e

    def addp(e, p):
        p = (p or '').strip()
        if p and pnorm(p) not in [pnorm(x) for x in e['p']]: e['p'].append(p)

    # ----- 1) dữ liệu của chính trang -----
    n_skip = 0
    own_rows = []
    for x in dt.full():
        if x.get('type') != 'word': continue
        raw = (x.get('han') or '').strip()
        if re.search(r'[A-Za-z+＋…～~]', raw) or not raw:
            n_skip += 1; continue
        raw = re.sub(r'[（(][^）)]*[）)]', '', raw)
        heads = [h.strip() for h in re.split(r'[/／、，,]', raw) if h.strip()]
        if not heads: n_skip += 1; continue
        pos = own_pos(x.get('wordType'))
        item = {'n': x.get('nghia') or '', 'pl': x.get('wordTypeLabel') or '', 'pg': pos,
                'lv': (x.get('tocfl') or '').strip(), 'hv': x.get('hanViet') or '',
                'ls': x.get('lesson') or '', 'p': x.get('pinyin') or ''}
        ex = []
        for q in (x.get('examples') or [])[:3]:
            if q and q.get('han'): ex.append([q.get('han'), q.get('pinyin') or '', q.get('vi') or ''])
        if ex: item['x'] = ex
        for h in heads:
            e = E(h)
            if not any(o['n'] == item['n'] and o['p'] == item['p'] for o in e['o']):
                e['o'].append(item)
            addp(e, item['p'])
            own_rows.append([h, item['p'], item['n'], pos, item['lv'], vnorm(item['n'] + ' ' + item['hv'])])
    print('own entries', sum(1 for e in ents.values() if e['o']), 'skipped', n_skip)

    # ----- 2) CC-CEDICT -----
    ced = json.load(open(a.cedict, encoding='utf-8'))
    simp = {}
    for r in ced['all']:
        t, s, py, g = r[0], r[1], r[2], r[3]
        glosses = g if isinstance(g, list) else [x.strip() for x in g.split('/') if x.strip()]
        e = E(t)
        p = cedict_py(py)
        e['e'].append({'p': p, 'g': glosses})
        addp(e, p)
        if s and s != t:
            e['s'] = s
            simp.setdefault(s, [])
            if t not in simp[s]: simp[s].append(t)
    print('cedict rows', len(ced['all']), 'cedict updated', ced.get('updated_at'))

    # ----- 3) Từ điển Bộ Giáo dục -----
    moe = json.load(open(a.moe, encoding='utf-8'))
    nm = 0
    for it in moe:
        t = it.get('title') or ''
        if not t or '{[' in t or '[' in t: continue
        e = E(t)
        if it.get('radical'):
            e['r'] = it['radical']; e['sc'] = it.get('stroke_count') or 0
        for h in it.get('heteronyms', []):
            defs = []
            for d in h.get('definitions', [])[:8]:
                dd = {'d': (d.get('def') or '').strip()}
                if not dd['d']: continue
                tp = (d.get('type') or '').strip()
                if tp: dd['t'] = tp
                exs = [re.sub(r'^如：', '', s).strip() for s in (d.get('example') or [])[:2]]
                if exs: dd['e'] = exs
                if d.get('synonyms'): dd['s'] = d['synonyms']
                if d.get('antonyms'): dd['a'] = d['antonyms']
                defs.append(dd)
            if not defs: continue
            py = (h.get('pinyin') or '').strip()
            e['m'].append({'p': py, 'z': (h.get('bopomofo') or '').strip(), 'd': defs})
            addp(e, py)
        nm += 1
    print('moe entries', nm, '-> total headwords', len(ents))

    # ----- ghi shard chi tiết: h/<cp % 256> -----
    buckets = collections.defaultdict(dict)
    prow = collections.defaultdict(list)
    for t, e in ents.items():
        if not (e['o'] or e['e'] or e['m']): continue
        out = {'t': t, 'p': e['p'][:6]}
        for k in ('s', 'r', 'sc'):
            if k in e: out[k] = e[k]
        if e['o']: out['o'] = e['o']
        if e['e']: out['e'] = e['e'][:6]
        if e['m']: out['m'] = e['m'][:4]
        # nhóm loại từ để lọc
        pg = []
        for o in e['o']:
            for g in o['pg']:
                if g not in pg: pg.append(g)
        for m in e['m']:
            for d in m['d']:
                for g in moe_pos(d.get('t')):
                    if g not in pg: pg.append(g)
        if pg: out['g'] = pg
        buckets[hb(t[0], 10)][t] = out
        rank = 0 if e['o'] else (1 if (e['m'] and e['e']) else 2)
        keys = set(pkey(p) for p in e['p'] if pkey(p))
        for k in keys:
            prow[k].append((rank, len(t), t, k))
    for b, d in buckets.items():
        write('h/%03x.json' % b, d)

    # ----- chỉ mục pinyin theo 2 chữ cái đầu (chia nhỏ tới 3 nếu quá lớn) -----
    cnt2 = collections.Counter()
    for k, rows in prow.items(): cnt2[k[:2]] += len(rows)
    deep = {p for p, n in cnt2.items() if n > 9000 and len(p) == 2}
    shards = collections.defaultdict(list)
    for k, rows in prow.items():
        n = 3 if k[:2] in deep else 2
        for r in rows: shards[k[:n]].append(r)
    deep_map = collections.defaultdict(list)
    for name, rows in shards.items():
        rows.sort()
        write('p/%s.json' % name, [[r[2], r[3]] for r in rows])
        if name[:2] in deep and len(name) == 3: deep_map[name[:2]].append(name)

    # ----- chỉ mục giản thể -> phồn thể: s/<cp % 64> -----
    sb = collections.defaultdict(dict)
    for s, ts in simp.items(): sb[hb(s[0], 8)][s] = ts
    for b, d in sb.items(): write('s/%02x.json' % b, d)

    # ----- danh sách từ riêng (tìm tiếng Việt, theo cấp độ) -----
    seen = set(); rows = []
    for r in own_rows:
        k = (r[0], vnorm(r[2]))
        if k in seen: continue
        seen.add(k); rows.append(r)
    write('own.json', rows)

    # ----- meta -----
    rad = {}
    idx = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    m = re.search(r'var RAD_TXT = "((?:[^"\\]|\\.)*)"', idx)
    if m:
        for line in json.loads('"' + m.group(1) + '"').split('\n'):
            q = line.split('|')
            if len(q) == 4: rad[q[0]] = [q[1], q[2], q[3]]
    lv = collections.Counter(r[4] for r in rows)
    write('meta.json', {'deep': deep_map, 'rad': rad, 'lv': lv,
                        'n_own': len(rows), 'n_all': len(ents), 'cedict': ced.get('updated_at'),
                        'built': __import__('datetime').date.today().isoformat()})
    tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
    nf = sum(len(fs) for _, _, fs in os.walk(OUT))
    print('files', nf, 'total MB', round(tot / 1e6, 1), 'deep', sorted(deep))


if __name__ == '__main__':
    main()
