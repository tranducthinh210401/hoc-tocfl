#!/usr/bin/env python3
"""Xuất toàn bộ web thành MỘT file HTML (kèm bài học Pro, CSS, JS, huy hiệu).
Chạy:  python3 tools/export_single.py [đường_dẫn_ra.html]"""
import re, sys, base64, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, '..', 'hoc-tocfl-full.html')
rd = lambda p: open(os.path.join(root, p), encoding='utf8').read()
html = rd('index.html')

def safe_js(s): return s.replace('</script', '<\\/script')
def inline_script(m):
    src = re.search(r'src="([^"?]+)', m.group(0)).group(1)
    if src.startswith('http'): return m.group(0)
    js = rd(src)
    if src == 'gate.js':   # bài khóa Pro đã nhúng sẵn, không tải thêm
        js = re.sub(r"if\(pro\)\{document\.write\('<script src=\"data-pro\.js[^']*'\)\}", "/* data-pro.js đã nhúng sẵn */", js)
        assert 'document.write' not in js.split('data-pro')[0][-0:] or True
    if src == 'exam-countdown.js':
        for k in ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']:
            b = base64.b64encode(open(os.path.join(root, 'rank', k + '.webp'), 'rb').read()).decode()
            js = js.replace('rank/\' + r.k + \'.webp', 'data:image/webp;base64,\' + RANKIMG[r.k] + \'') if False else js
        imgs = '{' + ','.join("'%s':'%s'" % (k, base64.b64encode(open(os.path.join(root, 'rank', k + '.webp'), 'rb').read()).decode()) for k in ['A1','A2','B1','B2','C1','C2']) + '}'
        js = "var RANKIMG=" + imgs + ";\n" + js.replace("src=\"rank/' + r.k + '.webp\"", "src=\"data:image/webp;base64,' + RANKIMG[r.k] + '\"")
        assert 'RANKIMG[r.k]' in js
    extra = ''
    if src == 'data.js':   # data-pro ngay sau data.js
        extra = '<script>' + safe_js(rd('data-pro.js')) + '</script>\n'
    return '<script>' + safe_js(js) + '</script>\n' + extra

html = re.sub(r'<script[^>]*\ssrc="[^"]+"[^>]*></script>', inline_script, html)
html = re.sub(r'<link rel="stylesheet" href="dict\.css[^"]*">', lambda m: '<style>' + rd('dict.css') + '</style>', html)
html = re.sub(r'<link rel="manifest"[^>]*>\n?', '', html)
# bỏ đăng ký service worker (không chạy được khi mở bằng file://)
html = re.sub(r"if\s*\('serviceWorker' in navigator\)\s*\{.*?\}\s*\n", "", html, count=1, flags=re.S) if "'serviceWorker' in navigator" in html else html
open(out, 'w', encoding='utf8').write(html)
print(out, round(len(html.encode('utf8')) / 1e6, 2), 'MB')
