# XENCE Research Report No.02 — PDF builder (ja / en). WeasyPrint + IPA P Gothic.
# python3 build.py  ->  assets/research/r02_{ja,en}_v1.pdf  and prints the meta used in src/research.json
import re, sys, json, pathlib, markdown
from weasyprint import HTML
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import figs

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = pathlib.Path(__file__).parent
META = json.load(open(HERE / 'meta.json'))

CSS = '''
@page { size: A4; margin: 22mm 20mm 20mm 20mm;
  @top-left { content: "XENCE Research 02"; font-size: 7pt; color: #696660; letter-spacing: .08em }
  @bottom-right { content: counter(page, decimal-leading-zero); font-size: 7pt; color: #696660 } }
@page cover { margin: 0; @top-left { content: none } @bottom-right { content: none } }
html { font-family: %(font)s; font-size: 9.6pt; line-height: 1.85; color: #111; }
body { margin: 0 }
.cover { page: cover; position: relative; width: 210mm; height: 297mm; background: #000; color: #fff; overflow: hidden }
.cover .top { position: absolute; left: 18mm; top: 18mm; right: 18mm; display: flex; justify-content: space-between; font-size: 8pt; letter-spacing: .06em }
.cover .top span:last-child { text-align: right; color: #A9A69F }
.cover h1 { position: absolute; left: 18mm; right: 18mm; top: 48mm; font-size: %(h1)s; line-height: 1.4; font-weight: 700; margin: 0 }
.cover .subt { position: absolute; left: 18mm; right: 18mm; top: %(subtop)s; font-size: 11.5pt; color: #FF5528; font-weight: 700 }
.cover img { position: absolute; left: 0; top: 120mm; width: 210mm }
.cover .tag { position: absolute; left: 18mm; right: 70mm; top: 245mm; font-size: 9.5pt; line-height: 1.8; color: #fff }
.cover .foot { position: absolute; left: 18mm; right: 18mm; bottom: 14mm; display: flex; justify-content: space-between; font-size: 7.5pt; color: #A9A69F }
h2 { font-size: 15pt; font-weight: 700; margin: 0 0 6mm; break-after: avoid }
h2.chap { break-before: page; border-top: 1px solid #111; padding-top: 5mm }
h2.chap .no { display: block; font-family: Montserrat, %(font)s; color: #FF5528; font-size: 44pt; font-weight: 400; line-height: 1; margin-bottom: 4mm }
h3 { font-size: 11pt; margin: 7mm 0 2mm; break-after: avoid }
p { margin: 0 0 3.2mm; text-align: justify }
strong { font-weight: 700 }
ul, ol { margin: 0 0 3.2mm; padding-left: 5mm }
li { margin-bottom: 1.2mm }
table { width: 100%%; border-collapse: collapse; font-size: 8.2pt; line-height: 1.55; margin: 3mm 0 5mm; break-inside: avoid }
th { text-align: left; font-weight: 700; border-bottom: 1px solid #111; padding: 1.6mm 2mm 1.6mm 0 }
td { border-bottom: 1px solid #D9D7D2; padding: 1.6mm 2mm 1.6mm 0; vertical-align: top }
figure { margin: 4mm 0 6mm; break-inside: avoid }
figure svg { width: 100%%; height: auto; display: block }
figcaption { font-size: 7.8pt; color: #696660; margin-top: 2mm }
figcaption b { color: #111; margin-right: 2mm }
.lead { font-size: 10.5pt; line-height: 1.9 }
.figs { display: grid; grid-template-columns: 1fr 1fr; column-gap: 10mm; row-gap: 7mm; margin-top: 4mm }
.figs div b { display: block; font-family: Montserrat, %(font)s; color: #FF5528; font-size: 26pt; font-weight: 400; line-height: 1.1 }
.figs div b small { font-size: 10pt; margin-left: 1mm; font-family: %(font)s }
.figs div p { font-size: 8.6pt; margin: 1.5mm 0 0.5mm; text-align: left }
.figs div i { font-style: normal; font-size: 7pt; color: #696660 }
.toc { list-style: none; padding: 0; margin: 0; border-top: 1px solid #111 }
.toc li { display: flex; padding: 3mm 0; border-bottom: 1px solid #D9D7D2; font-size: 10pt; margin: 0 }
.toc li span { color: #FF5528; width: 12mm; font-family: Montserrat, %(font)s }
.find { counter-reset: f; list-style: none; padding: 0 }
.find li { counter-increment: f; padding-left: 8mm; position: relative; margin-bottom: 2.6mm }
.find li::before { content: counter(f); position: absolute; left: 0; color: #FF5528; font-family: Montserrat, %(font)s }
.find li b { display: block }
.page { break-before: page }
.colophon { font-size: 8pt; line-height: 1.8; color: #444; border-top: 1px solid #111; padding-top: 4mm; margin-top: 10mm }
'''


def render(L):
    m = META[L]
    font = "'IPAPGothic'" if L == 'ja' else "Montserrat, 'IPAPGothic'"
    md = open(HERE / f'{L}.md').read()
    nums = {k: i + 1 for i, k in enumerate(figs.ORDER)}
    word = '図' if L == 'ja' else 'Figure '
    md = re.sub(r'\{\{ref:(\w+)\}\}', lambda mm: f'{word}{nums[mm.group(1)]}', md)
    html = markdown.markdown(md, extensions=['tables'])

    def fig(mm):
        k = mm.group(1)
        return (f'<figure>{figs.FIGS[k](L, font)}<figcaption><b>{word}{nums[k]}</b>{figs.CAP[L][k]}</figcaption></figure>')
    html = re.sub(r'<p>\{\{fig:(\w+)\}\}</p>', fig, html)
    # chapters: "## 1　Title" -> big number; appendices / references also start a page
    def chap(mm):
        title = mm.group(1)
        n = re.match(r'^(\d+)　(.*)$', title)
        if n:
            return f'<h2 class="chap"><span class="no">{int(n.group(1)):02d}</span>{n.group(2)}</h2>'
        a = re.match(r'^(付録[A-C]|Appendix [A-C])　(.*)$', title)
        if a:
            return f'<h2 class="chap"><span class="no">{a.group(1)[-1]}</span>{a.group(2)}</h2>'
        return f'<h2 class="chap">{title}</h2>'
    html = re.sub(r'<h2>(.*?)</h2>', chap, html)
    # summary is set on its own page; drop it from body (it is rendered from meta)
    html = re.sub(r'<h2 class="chap">(要旨|Summary)</h2>.*?(?=<h2 class="chap">)', '', html, count=1, flags=re.S)

    figs_html = ''.join(f'<div><b>{v}<small>{u}</small></b><p>{d}</p><i>{s}</i></div>' for v, u, d, s in m['figures'])
    find_html = ''.join(f'<li><b>{h}</b>{t}</li>' for h, t in m['findings'])
    toc_html = ''.join(f'<li><span>{k+1:02d}</span>{x}</li>' for k, x in enumerate(m['toc']))
    summary_md = open(HERE / f'{L}.md').read().split('## 1　')[0]
    summary_html = markdown.markdown(summary_md.split('\n', 1)[1])
    J = {'ja': dict(sum='要旨', fig='数字で見る', find='主な知見', toc='目次', foot=('株式会社XENCE', '名古屋大学発ベンチャー', 'xencegroup.com')),
         'en': dict(sum='Summary', fig='At a glance', find='Key findings', toc='Contents', foot=('XENCE Inc.', 'Nagoya University spin-off', 'xencegroup.com'))}[L]
    cover = (f'<section class="cover"><div class="top"><span>XENCE Research</span><span>Report No.02<br>2026.12</span></div>'
             f'<h1>{m["title_cover"]}</h1><div class="subt">{m["subtitle"]}</div>'
             f'<img src="file://{ROOT}/assets/research/r02_still_{L}_v1.png">'
             f'<div class="tag">{m["tagline"]}</div>'
             f'<div class="foot"><span>{J["foot"][0]}</span><span>{J["foot"][1]}</span><span>{J["foot"][2]}</span></div></section>')
    front = (f'<h2>{J["sum"]}</h2><div class="lead">{summary_html}</div>'
             f'<h2 class="chap">{J["find"]}</h2><ol class="find">{find_html}</ol>'
             f'<h2 class="chap">{J["fig"]}</h2><div class="figs">{figs_html}</div>'
             f'<h2 class="chap">{J["toc"]}</h2><ol class="toc">{toc_html}</ol>')
    colophon = f'<div class="colophon">{m["colophon"]}</div>'
    css = CSS % dict(font=font, h1='21pt' if L == 'ja' else '19pt', subtop='92mm' if L == 'ja' else '96mm')
    doc = f'<html lang="{L}"><head><meta charset="utf-8"><title>XENCE Research 02</title><style>{css}</style></head><body>{cover}<div class="page">{front}</div>{html}{colophon}</body></html>'
    (HERE / f'_preview_{L}.html').write_text(doc)
    out = ROOT / f'assets/research/r02_{L}_v1.pdf'
    HTML(string=doc, base_url=str(HERE)).write_pdf(out)
    return out


if __name__ == '__main__':
    for L in ['ja', 'en']:
        print(render(L))
