import json
# Generates the static sub pages: /contact/, /contact/thanks/, /news/ (and /en/ versions).
# Run from the repo root:  python3 src/pages.py
import os, html

ACCENT = '#FF5528'
# Google Apps Script web app "XENCE Web 問い合わせ受付" (writes to the sheet "XENCE ウェブサイト 問い合わせ" and mails info@)
CONTACT_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwNJH9zN1_IyPzqld1dCi79nolaWi8QMdSWEU2YYkVTVo6E-hAZbu9atOSL57GQKK-U/exec'

T = {
 'ja': dict(
   pre='', other='/en', lang_ja='color:#fff', lang_en='color:#8a877f',
   font="'Zen Kaku Gothic New', sans-serif",
   title_contact='XENCE | Contact', title_thanks='XENCE | 送信完了', title_news='XENCE | News',
   lead='ご相談やお問い合わせなど、まずはフォームからお気軽にお問い合わせください。<br>建築の設計・施工、未活用材を使ったプロダクト開発、ファシリティマネジメント、LCA算定支援などのご相談を受け付けています。',
   type_label='お問い合わせ種別',
   types=[('build','建てたい・置きたい','温室、宿、住宅、什器の設計施工'),('resource','資源を活かしたい','製材所・解体事業者・自治体の方'),('partner','技術で組みたい','企業・大学・海外パートナーの方'),('invest','投資・事業提携','投資家・事業会社の方'),('recruit','採用・インターン','職種への応募、インターンのご相談'),('other','その他','取材・その他のご相談')],
   name='お名前', company='会社名', email='メールアドレス', message='お問い合わせ内容', req='必須', opt='任意',
   privacy='<a href="https://xencegroup.com/privacy-policy" target="_blank" rel="noopener">プライバシーポリシー</a>に同意する',
   submit='送信する', sending='送信中…', failed='送信できませんでした。お手数ですが info@xencegroup.com までメールでご連絡ください。',
   thanks_h='お問い合わせありがとうございました。', thanks_p='内容を確認のうえ、担当者よりご連絡いたします。<br>数日経っても返信がない場合は、お手数ですが info@xencegroup.com までご連絡ください。', back='トップへ戻る',
   news_lead='XENCEのお知らせ、受賞、メディア掲載。', loading='読み込み中…', news_back='← ニュース一覧へ', notfound='記事が見つかりませんでした。',
   foot1='株式会社XENCE ／ XENCE一級建築士事務所<br>愛知県知事登録（い－4）第14198号',
   foot2='Nagoya — 愛知県名古屋市中区栄1-29-29 SIMON 10 SAKAE 401'),
 'en': dict(
   pre='/en', other='', lang_ja='color:#8a877f', lang_en='color:#fff',
   font="Montserrat, 'Zen Kaku Gothic New', sans-serif",
   title_contact='XENCE | Contact', title_thanks='XENCE | Thank you', title_news='XENCE | News',
   lead='Tell us what you would like to build, supply or explore together.<br>We take on architectural design and construction, products made from unused timber, facility management and LCA support.',
   type_label='Topic',
   types=[('build','Build with us','Greenhouses, guesthouses, homes and furniture'),('resource','Supply materials','Sawmills, demolition firms and municipalities'),('partner','Partner on technology','Companies, universities and overseas partners'),('invest','Invest or partner','Investors and corporate partners'),('recruit','Careers & internships','Apply for a role or an internship'),('other','Other','Press and anything else')],
   name='Name', company='Company', email='Email', message='Message', req='Required', opt='Optional',
   privacy='I agree to the <a href="https://xencegroup.com/en/privacy-policy" target="_blank" rel="noopener">privacy policy</a>',
   submit='Send', sending='Sending…', failed='Your message could not be sent. Please email info@xencegroup.com.',
   thanks_h='Thank you for getting in touch.', thanks_p='We will review your message and reply soon.<br>If you have not heard from us within a few days, please write to info@xencegroup.com.', back='Back to top',
   news_lead='Announcements, awards and press coverage from XENCE.', loading='Loading…', news_back='← All news', notfound='Article not found.',
   foot1='XENCE Inc. ／ XENCE First-class Architect Office<br>Registered in Aichi Prefecture (I-4) No. 14198',
   foot2='Nagoya — SIMON 10 SAKAE 401, 1-29-29 Sakae, Naka-ku, Nagoya, Japan'),
}

CSS = '''
*{box-sizing:border-box}
body{margin:0;background:#000;color:#fff;font-family:%(font)s;-webkit-font-smoothing:antialiased}
a{color:#fff;text-decoration:none}a:hover{color:%(accent)s}
.en{font-family:Montserrat,sans-serif}
header{position:sticky;top:0;z-index:50;background:rgba(0,0,0,.62);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;padding:18px 4vw}
header .logo{display:flex;align-items:center}header .logo img{height:22px;width:auto;display:block}
header nav{display:flex;gap:26px;flex-wrap:wrap;align-items:center;font-size:14px;font-weight:600}
header .cta{background:#fff;color:#000;padding:12px 22px;border-radius:999px;font-weight:700}
header .cta:hover{color:#000;opacity:.85}
header .lang{font-size:13px}
main{max-width:1440px;margin:0 auto;padding:120px 4vw 140px}
h1{margin:0 0 32px;font-size:clamp(48px,7vw,104px);font-weight:900;line-height:1;letter-spacing:-.01em}
.lead{max-width:760px;margin:0 0 72px;font-size:16px;line-height:2;color:#D8D6D1}
.grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:64px;border-top:1px solid #fff;padding-top:48px}
.side{font-size:13px;line-height:1.9;color:#A9A69F}
.side b{display:block;color:#fff;font-size:14px;margin-bottom:6px}
fieldset{border:0;margin:0 0 40px;padding:0}
legend,.lab{display:flex;gap:10px;align-items:baseline;font-size:13px;font-weight:700;margin-bottom:14px;padding:0}
.tag{font-size:11px;font-weight:700;color:%(accent)s}.tag.o{color:#8a877f}
.types{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:#333;border:1px solid #333}
.types label{background:#000;padding:22px 24px;cursor:pointer;display:block;transition:background .3s}
.types label:hover{background:#151514}
.types label:last-child:nth-child(odd){grid-column:1/-1}
.types input{position:absolute;opacity:0;pointer-events:none}
.types .n{font-size:11px;color:%(accent)s}
.types .t{display:block;margin-top:8px;font-size:17px;font-weight:700}
.types .d{display:block;margin-top:6px;font-size:12.5px;color:#A9A69F;line-height:1.6}
.types input:checked + span{display:block}
.types label:has(input:checked){background:#fff;color:#000}
.types label:has(input:checked) .d{color:#333}
.types label:has(input:focus-visible){outline:2px solid %(accent)s;outline-offset:-2px}
.field{margin-bottom:36px}
.field input,.field textarea{width:100%%;background:transparent;border:0;border-bottom:1px solid #555;color:#fff;font:inherit;font-size:17px;padding:10px 0 14px;border-radius:0;outline:none;transition:border-color .3s}
.field textarea{min-height:200px;resize:vertical;line-height:1.8;border:1px solid #555;padding:14px 16px}
.field input:focus,.field textarea:focus{border-color:#fff}
.field input::placeholder,.field textarea::placeholder{color:#555}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:40px}
.agree{display:flex;gap:12px;align-items:center;font-size:14px;margin:8px 0 40px;cursor:pointer}
.agree input{width:18px;height:18px;accent-color:%(accent)s;margin:0}
.agree a{text-decoration:underline;text-underline-offset:3px}
button{font:inherit;background:#fff;color:#000;border:0;border-radius:999px;padding:18px 40px;font-size:15px;font-weight:700;cursor:pointer;display:inline-flex;gap:12px;align-items:center;transition:opacity .3s}
button:hover{opacity:.85}button[disabled]{opacity:.4;cursor:default}
button .dot{color:%(accent)s}
.hp{position:absolute;left:-9999px}
.news{border-top:1px solid #fff}
.news a{display:grid;grid-template-columns:120px minmax(0,1fr) 24px;gap:24px;align-items:baseline;padding:24px 0;border-bottom:1px solid #333;transition:background .3s}
.news a:hover{background:#151514;color:#fff}
.news .d{font-size:13px;color:#A9A69F}.news .t{font-size:17px;line-height:1.7}.news .ar{color:%(accent)s}
.muted{color:#8a877f;font-size:14px}
article{max-width:860px}
article .date{font-size:13px;color:#A9A69F;margin-bottom:20px}
article h1{font-size:clamp(28px,3.4vw,46px);line-height:1.45;font-weight:900;letter-spacing:0;margin-bottom:48px}
article img{width:100%%;height:auto;display:block;margin:0 0 48px;background:#111}
article .body{font-size:16.5px;line-height:2.1;color:#E8E6E1;border-top:1px solid #333;padding-top:40px}
article .body p{margin:0 0 1.6em}
article .body figure{margin:2.4em 0}
article .body .video{position:relative;aspect-ratio:16/9;margin:0 0 2.4em;background:#111}
article .body .video iframe{position:absolute;inset:0;width:100%%;height:100%%;border:0}
article .body figure img{margin:0;width:100%%;height:auto}
article .body figcaption{font-size:13px;color:#A9A69F;margin-top:10px;line-height:1.7}
article .body h2{font-size:22px;line-height:1.6;font-weight:900;margin:2.4em 0 1em;color:#fff}
article .body .lead-in{font-size:18px;font-weight:700;color:#fff;margin-bottom:2em}
article .body a{color:%(accent)s;word-break:break-all}
.back{display:inline-block;margin-top:56px;font-size:14px;color:#A9A69F}
footer{border-top:1px solid #222;padding:64px 4vw;display:flex;justify-content:space-between;flex-wrap:wrap;gap:32px;font-size:13px;color:#A9A69F;line-height:1.9}
footer .f{margin:0 0 12px;color:#fff;font-weight:800;font-size:20px}
footer .fl a{color:#A9A69F}footer .fl a:hover{color:%(accent)s}
.eyebrow{margin:0 0 16px;font-size:13px;letter-spacing:.22em;color:#A9A69F}
.dl{display:grid;grid-template-columns:200px minmax(0,1fr);border-top:1px solid #fff;margin:0 0 96px}
.dl dt,.dl dd{margin:0;padding:22px 0;border-bottom:1px solid #333;font-size:15px;line-height:1.9}
.dl dt{color:#A9A69F;font-size:13px;padding-right:24px}
.dl dd a{text-decoration:underline;text-underline-offset:3px}
h2.sec{font-size:clamp(28px,3vw,44px);font-weight:900;margin:0 0 28px}
.tl{list-style:none;margin:0 0 96px;padding:0;border-top:1px solid #fff}
.tl li{display:grid;grid-template-columns:140px minmax(0,1fr);gap:24px;padding:20px 0;border-bottom:1px solid #333;font-size:15px;line-height:1.8}
.tl li span:first-child{color:#A9A69F}
.tl li a{text-decoration:underline;text-underline-offset:3px}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:48px 24px}
.pgrid a{display:block}.pgrid img{width:100%%;aspect-ratio:3/2;object-fit:cover;display:block;background:#111;transition:opacity .3s}.pgrid a:hover img{opacity:.85}
.pgrid .n{display:block;margin-top:16px;font-size:12px;color:%(accent)s;letter-spacing:.14em}.pgrid .t{display:block;margin-top:6px;font-size:19px;font-weight:800;line-height:1.5}.pgrid .m{display:block;margin-top:6px;font-size:13px;color:#A9A69F}
.phero{width:100%%;max-height:72vh;aspect-ratio:16/9;object-fit:cover;display:block;background:#111;margin:0 0 56px}
.pbody{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:64px;border-top:1px solid #fff;padding-top:40px;margin-bottom:96px}
.pbody p{margin:0 0 1.4em;font-size:17px;line-height:2.05;color:#E8E6E1}
.pbody .meta{display:grid;grid-template-columns:88px 1fr;row-gap:14px;font-size:14px;align-self:start}
.pbody .meta span:nth-child(odd){color:#A9A69F}
.rel a{display:block;padding:18px 0;border-bottom:1px solid #333;font-size:15px}
.pn{display:flex;justify-content:space-between;gap:24px;border-top:1px solid #333;padding-top:28px;font-size:14px;color:#A9A69F}
.pn a{color:#A9A69F}.pn a:hover{color:%(accent)s}
.pse{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;border-top:1px solid #fff;margin:0 0 96px}
.pse div{padding:32px 32px 8px 0}.pse div+div{padding-left:32px;border-left:1px solid #333}
.pse .n{display:block;font-size:12px;letter-spacing:.14em;color:%(accent)s;margin-bottom:14px}
.pse h3{margin:0 0 16px;font-size:20px;font-weight:800}
.pse p{margin:0;font-size:15px;line-height:2;color:#D8D6D1}
.pgal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:40px 24px;margin:0 0 96px}
.pgal figure{margin:0}.pgal figure.w{grid-column:1/-1}
.pgal img,.pgal video{width:100%%;height:auto;display:block;background:#111}
.pgal figcaption{margin-top:12px;font-size:13px;line-height:1.7;color:#A9A69F}
.pvid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;margin:0 0 96px}
.pvid video{width:100%%;aspect-ratio:16/9;display:block;background:#111}
.rel a .ext{color:%(accent)s;margin-left:8px}
.cta2{display:inline-block;margin-top:48px;background:#fff;color:#000;padding:16px 28px;border-radius:999px;font-weight:700}.cta2:hover{color:#000;opacity:.85}
@media (max-width:860px){
 header nav .sec{display:none}
 header .cta{padding:10px 16px;font-size:12px}
 header .logo img{height:18px}
 main{padding:72px 5vw 100px}
 .grid{grid-template-columns:1fr;gap:40px}
 .row2{grid-template-columns:1fr;gap:0}
 .types{grid-template-columns:1fr}
 .news a{grid-template-columns:1fr 20px;gap:4px 12px}
 .news .d{grid-column:1/-1}
 .dl{grid-template-columns:1fr}.dl dt{padding-bottom:0;border-bottom:0}
 .tl li{grid-template-columns:1fr;gap:4px}
 .pbody{grid-template-columns:1fr;gap:40px}
 .pse{grid-template-columns:1fr}.pse div,.pse div+div{padding:28px 0 4px;border-left:0}.pse div+div{border-top:1px solid #333}
 .pgal{grid-template-columns:1fr;gap:32px}
}
'''

# Footer links. Add note / LinkedIn here (label, url) once their URLs are fixed.
SOCIAL = [('Instagram', 'https://www.instagram.com/xence_architecture_studio/'), ('Instagram — XENCE Engineering', 'https://www.instagram.com/xence.engineering/')]
def foot_links(L):
    pre = T[L]['pre']
    nav = [('Company' if L == 'en' else '会社概要', pre + '/company/'), ('Projects' if L == 'en' else 'プロジェクト', pre + '/projects/'), ('News', pre + '/news/'), ('Research', pre + '/research/'), ('Contact' if L == 'en' else 'お問い合わせ', pre + '/contact/')]
    a = lambda l, u, ext=False: f'<a href="{u}"' + (' target="_blank" rel="noopener"' if ext else '') + f'>{l}</a>'
    return ('<div class="fl">' + '<br>'.join(a(l, u) for l, u in nav) + '</div>'
            '<div class="fl en">' + '<br>'.join(a(l + ' ↗', u, True) for l, u in SOCIAL) + '<br><a href="mailto:info@xencegroup.com">info@xencegroup.com</a><br>© XENCE Inc.</div>')

def shell(L, title, body, path, script='', head=''):
    t = T[L]; pre = t['pre']
    nav = ''.join(f'<a class="sec" href="{pre}/#{a}">{b}</a>' for a, b in [('model','Model'),('technology','Technology'),('projects','Projects'),('news','News'),('growth','Investors')])
    nav += f'<a class="sec" href="{pre}/research/">Research</a>'
    return f'''<!doctype html>
<html lang="{L}">
<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-HWD96CMB00"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}if(/^(www[.])?xencegroup[.]com$/.test(location.hostname)){{gtag("js",new Date());gtag("config","G-HWD96CMB00");}}</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
{head}<link rel="icon" type="image/svg+xml" href="/assets/favicon_x2026.svg"><link rel="apple-touch-icon" href="/assets/apple-touch-icon_x2026.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800;900&amp;family=Zen+Kaku+Gothic+New:wght@400;500;700;900&amp;display=swap" rel="stylesheet">
<style>{CSS % dict(font=t['font'], accent=ACCENT)}</style>
</head>
<body>
<header>
<a class="logo en" href="{pre}/"><img src="/assets/logo_xence_wh_2026.svg" alt="XENCE" width="126" height="22"></a>
<nav class="en">{nav}
<a class="cta" href="{pre}/contact/">CONTACT <span style="color:{ACCENT}">●</span></a>
<span class="lang"><a href="{path}" style="{t['lang_ja']}">JA</a> / <a href="/en{path}" style="{t['lang_en']}">EN</a></span>
</nav>
</header>
{body}
<footer>
<div><p class="f en"><img src="/assets/logo_xence_wh_2026.svg" alt="XENCE" width="103" height="18" style="height:18px;width:auto;display:block"></p>{t['foot1']}</div>
<div>{t['foot2']}</div>
{foot_links(L)}
</footer>
{script}
<script src="/lib/mnav.js" defer></script>
</body>
</html>
'''

def contact(L):
    t = T[L]; pre = t['pre']
    types = ''.join(f'<label><input type="radio" name="type" value="{v}"{" required" if i == 0 else ""}><span class="n en">{i+1:02d}</span><span class="t">{a}</span><span class="d">{b}</span></label>' for i, (v, a, b) in enumerate(t['types']))
    side = ('<div class="side"><b>株式会社XENCE</b>〒460-0008<br>愛知県名古屋市中区栄一丁目29番29号<br>SIMON 10 SAKAE 401<br><br><b>メール</b><a href="mailto:info@xencegroup.com">info@xencegroup.com</a></div>' if L == 'ja' else
            '<div class="side"><b>XENCE Inc.</b>SIMON 10 SAKAE 401<br>1-29-29 Sakae, Naka-ku<br>Nagoya 460-0008, Japan<br><br><b>Email</b><a href="mailto:info@xencegroup.com">info@xencegroup.com</a></div>')
    req = f'<span class="tag">{t["req"]}</span>'; opt = f'<span class="tag o">{t["opt"]}</span>'
    body = f'''<main>
<h1 class="en">Contact</h1>
<p class="lead">{t['lead']}</p>
<div class="grid">
{side}
<form name="contact" method="POST" action="{CONTACT_ENDPOINT}" data-thanks="{pre}/contact/thanks/">
<input type="hidden" name="lang" value="{L}">
<p class="hp"><label>Don’t fill this out: <input name="bot-field"></label></p>
<fieldset><legend>{t['type_label']} {req}</legend><div class="types">{types}</div></fieldset>
<div class="row2">
<div class="field"><label class="lab" for="f-name">{t['name']} {req}</label><input id="f-name" name="name" required autocomplete="name"></div>
<div class="field"><label class="lab" for="f-company">{t['company']} {opt}</label><input id="f-company" name="company" autocomplete="organization"></div>
</div>
<div class="field"><label class="lab" for="f-email">{t['email']} {req}</label><input id="f-email" name="email" type="email" required autocomplete="email"></div>
<div class="field"><label class="lab" for="f-msg">{t['message']} {req}</label><textarea id="f-msg" name="message" required></textarea></div>
<label class="agree"><input type="checkbox" name="privacy" value="agree" required><span>{t['privacy']}</span></label>
<button type="submit">{t['submit']} <span class="dot">→</span></button>
</form>
</div>
</main>'''
    rl = ['Architect（一級建築士）','Construction Manager（施工管理者）','Facility Manager（アセット管理者）','Intern（インターン）','希望職種：'] if L=='ja' else ['Architect','Construction Manager','Facility Manager','Intern','Role: ']
    script = f'''<script>
(function(){{
var p=new URLSearchParams(location.search).get('type');
var r=p&&document.querySelector('input[name="type"][value="'+p.replace(/[^a-z]/g,'')+'"]'); if(r) r.checked=true;
var ro=new URLSearchParams(location.search).get('role'); var RL={{architect:'{rl[0]}',construction:'{rl[1]}',facility:'{rl[2]}',intern:'{rl[3]}'}}; if(ro&&RL[ro]){{var m=document.getElementById('f-msg'); if(m&&!m.value) m.value='{rl[4]}'+RL[ro]+'\\n\\n';}}
var q=new URLSearchParams(location.search),jt=(q.get('joint')||'').slice(0,60),dm=(q.get('dims')||'').slice(0,300); if(jt){{var mj=document.getElementById('f-msg'); if(mj&&!mj.value) mj.value='Joint: '+jt+(dm?'\\nDimensions: '+dm:'')+'\\n\\nProject and location: \\nWhat we need: ';}}
var f=document.querySelector('form');
f.addEventListener('submit',function(ev){{
 ev.preventDefault();var b=f.querySelector('button');b.disabled=true;b.firstChild.nodeValue='{t['sending']} ';
 fetch(f.action,{{method:'POST',mode:'no-cors',body:new URLSearchParams(new FormData(f))}})
  .then(function(){{location.href=f.dataset.thanks;}})
  .catch(function(){{b.disabled=false;b.firstChild.nodeValue='{t['submit']} ';alert('{t['failed']}');}});
}});
}})();
</script>'''
    return shell(L, t['title_contact'], body, '/contact/', script)

def thanks(L):
    t = T[L]; pre = t['pre']
    body = f'''<main>
<h1 class="en">Thank you</h1>
<p class="lead" style="margin-bottom:24px;color:#fff;font-size:20px;font-weight:700">{t['thanks_h']}</p>
<p class="lead">{t['thanks_p']}</p>
<a class="back" href="{pre}/">← {t['back']}</a>
</main>'''
    return shell(L, t['title_thanks'], body, '/contact/thanks/')

def news(L):
    t = T[L]
    body = f'''<main id="news-root">
<h1 class="en">News</h1>
<p class="lead">{t['news_lead']}</p>
<div class="news" id="news-list"><p class="muted" style="padding:24px 0">{t['loading']}</p></div>
</main>'''
    script = f'''<script type="module">
import {{ loadNews, newsHref, isExternal }} from '/lib/news.js';
const L = '{L}', PRE = '{t['pre']}';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}})[c]);
const link = (t) => t.replace(/(https?:\\/\\/[^\\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
const fmtBody = (s) => esc(s.trim()).split(/\\n\\s*\\n/).map((p) => {{
  const im = p.match(/^!\\[([^\\]]*)\\]\\(([^)\\s]+)\\)$/);
  if (im) {{ const src = im[2].startsWith('drive:') ? 'https://lh3.googleusercontent.com/d/' + im[2].slice(6) + '=w1600' : im[2]; return '<figure><img src="' + src + '" alt="' + im[1] + '" loading="lazy">' + (im[1] ? '<figcaption>' + im[1] + '</figcaption>' : '') + '</figure>'; }}
  const yt = p.match(/^\\[youtube:([\\w-]{{6,}})\\]$/);
  if (yt) return '<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] + '" title="YouTube" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>';
  if (p.startsWith('## ')) return '<h2>' + p.slice(3) + '</h2>';
  if (p.startsWith('&gt; ')) return '<p class="lead-in">' + link(p.slice(5).replace(/\\n/g, '<br>')) + '</p>';
  return '<p>' + link(p.replace(/\\n/g, '<br>')) + '</p>';
}}).join('');
const id = new URLSearchParams(location.search).get('id');
const root = document.getElementById('news-root');
loadNews().then((list) => {{
  if (id) {{
    const n = list.find((x) => x.id === id);
    if (!n) {{ root.innerHTML = '<p class="lead">{t['notfound']}</p><a class="back" href="' + PRE + '/news/">{t['news_back']}</a>'; return; }}
    const title = L === 'en' ? (n.en || n.ja) : n.ja;
    const body = L === 'en' ? (n.bodyEn || n.bodyJa) : n.bodyJa;
    document.title = 'XENCE | ' + title;
    root.innerHTML = '<article><div class="date en">' + esc(n.date) + '</div><h1>' + esc(title) + '</h1>' + (n.img ? '<img src="' + esc(n.img) + '" alt="">' : '') + '<div class="body">' + fmtBody(body || '') + (n.link ? '<p><a href="' + esc(n.link) + '" target="_blank" rel="noopener">' + esc(n.link) + '</a></p>' : '') + '</div><a class="back" href="' + PRE + '/news/">{t['news_back']}</a></article>';
    return;
  }}
  document.getElementById('news-list').innerHTML = list.map((n) => {{
    const href = newsHref(n, L) || '#'; const ext = isExternal(href);
    return '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><span class="d en">' + esc(n.date) + '</span><span class="t">' + esc(L === 'en' ? (n.en || n.ja) : n.ja) + '</span><span class="ar en">' + (ext ? '↗' : '→') + '</span></a>';
  }}).join('');
}});
</script>'''
    return shell(L, t['title_news'], body, '/news/', script)

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for L in ('ja', 'en'):
    base = os.path.join(root, '' if L == 'ja' else 'en')
    for rel, fn in (('contact', contact), ('contact/thanks', thanks), ('news', news)):
        d = os.path.join(base, rel); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(fn(L))
        print(os.path.relpath(os.path.join(d, 'index.html'), root))

# ---------------------------------------------------------------- company & projects
import re as _re, json as _json
def _app_data(L):
    src = open(os.path.join(root, 'app.js' if L == 'ja' else 'en/app.js'), encoding='utf-8').read()
    return _json.loads(_re.search(r'this\.D = (\{.*?\});\n', src).group(1))
SLUG = {'p1': 'circular-timber-greenhouse', 'p2': 'higashiura-greenhouse', 'p3': 'daikanyama-tsite-lantern-bench', 'p4': 'nagoya-university-ctecs-furniture',
        'p11': 'waam-3d-printed-bench', 'p12': 'woodnode', 'p7': 'large-diameter-timber-house', 'p8': 'wood-flour-resin-pellets',
        'p21': 'memu-open-research-campus', 'p22': 'nagoya-university-idea-stoa', 'p23': 'monomiyusan'}
# news ids related to each project (shown as links on the project page)
REL = {'p1': ['260602', '251001', '250930', '260116', '260630', '9VckaqYJ', 'zNSZMKlS', '251220'], 'p3': ['_kRFwB8a', '9LhNPbQ0'], 'p12': ['241120']}
_clean = lambda v: _re.sub(r'\s*\[[^\]]*\]', '', v or '').strip()
def _news():
    src = open(os.path.join(root, 'lib/news.js'), encoding='utf-8').read()
    return {n['id']: n for n in _json.loads(_re.search(r'export const FALLBACK = (\[.*?\]);\n', src, _re.S).group(1))}

def company(L):
    pre = T[L]['pre']; N = _news()
    nl = lambda i: (pre + '/news/?id=' + i)
    if L == 'ja':
        rows = [('社名', '株式会社XENCE（ゼンス／ぜんす）'), ('英文表記', 'XENCE Inc.'), ('設立', '2022年1月28日（2026年1月1日 合同会社から株式会社へ組織変更）'),
                ('代表者', '代表取締役CEO 小澤巧太郎（一級建築士）'), ('本社', '〒460-0008 愛知県名古屋市中区栄一丁目29番29号 SIMON 10 SAKAE 401'), ('拠点', '名古屋（愛知県）'),
                ('資本金', '300万円'), ('事業内容', '建築および製造物のデザイン・設計・施工・運営およびコンサルティング<br>サーキュラー木造温室™の設計施工、未利用材・規格外材の建築利用、施設の指定管理・ファシリティマネジメント、LCA・ホールライフカーボン算定、Material Passport'),
                ('建築士事務所登録', 'XENCE一級建築士事務所　一級 愛知県知事登録（い－4）第14198号'), ('法人番号', '1180003023459'), ('認定', '名古屋大学発ベンチャー（2026年4月）'),
                ('部門', 'XENCE Architecture Studio（設計）／ XENCE Engineering（施工、2026年6月発足）'), ('お問い合わせ', '<a href="mailto:info@xencegroup.com">info@xencegroup.com</a>　／　<a href="' + pre + '/contact/">お問い合わせフォーム</a>')]
        hist = [('2022年1月', '合同会社XENCE 設立', None), ('2023年3月', '一級建築士事務所を登録', None), ('2024年11月', '金属3Dプリンター製接合部の開発が第36回技術研究発表会 優秀賞を受賞', '241120'),
                ('2025年9月', 'サーキュラー木造温室がウッドデザイン賞2025・グッドデザイン賞2025を受賞', '251001'), ('2026年1月', '株式会社XENCEへ組織変更、コーポレートロゴを刷新', '260101'),
                ('2026年1月', 'サーキュラー木造温室が超異分野学会 愛知フォーラム2026 大冷工業賞を受賞', '260116'), ('2026年4月', '名古屋大学発ベンチャーに認定', '260407'),
                ('2026年6月', 'サーキュラー木造温室™が Red Dot Design Award 2026 アーバンデザイン部門を受賞', '260602'), ('2026年6月', '施工部門「XENCE Engineering」を発足', '260616'),
                ('2026年6月', '愛知県「革新事業創造事業費補助金」に採択', '260630'), ('2026年10月', '代官山T-SITEで木材トレーサビリティ（Product Passport）の試験運用を開始', '9LhNPbQ0')]
        media = [('2025年11月', 'MAINTAINABLE「建てるほどCO2が減る温室」', 'https://maintainable.jp/circular/xence/26/11/2025/'), ('2025年12月', 'AXIS web「XENCEが循環型木造温室を販売開始」', 'https://www.axismag.jp/posts/2025/12/688378.html'), ('2025年12月', '日経クロステック「建設3Dプリンターと木の端材の融合」', '251220'), ('2026年3月', '中京テレビ「アプデの森」', 'zNSZMKlS'), ('2026年6月', 'MAINTAINABLE「サーキュラー木造温室が国際デザイン賞を受賞」', 'https://maintainable.jp/circular/xence-circular-wooden-greenhouse-red-dot-design-award-2026/18/06/2026/'), ('2026年7月', '日刊木材新聞', '9VckaqYJ')]
        h1, lead, h_hist, h_media = 'Company', 'XENCEは、建設業が使わずに手放してきた木材を、デジタル技術で建築に変える名古屋大学発のスタートアップです。設計・施工・指定管理をひと続きで担い、素材を社会の中で循環させます。', '沿革', 'メディア掲載'
        team = '<p class="lead">チームは<a href="/#studio" style="text-decoration:underline;text-underline-offset:3px">トップページのPeople</a>をご覧ください。</p>'
    else:
        rows = [('Company name', 'XENCE Inc. (株式会社XENCE)'), ('Founded', '28 January 2022 (reorganised as a kabushiki kaisha on 1 January 2026)'), ('CEO', 'Kotaro Ozawa, Founder & CEO (first-class registered architect)'),
                ('Head office', 'SIMON 10 SAKAE 401, 1-29-29 Sakae, Naka-ku, Nagoya, Aichi 460-0008, Japan'), ('Base', 'Nagoya, Japan'), ('Capital', 'JPY 3 million'),
                ('Business', 'Design, engineering, construction, operation and consulting for buildings and products: the Circular Timber Greenhouse™, building with unused and non-standard timber, facility management, LCA and whole-life carbon, Material Passport'),
                ('Registration', 'XENCE First-class Architect Office, Aichi Prefecture registration (I-4) No. 14198'), ('Corporate number', '1180003023459'), ('Certification', 'Nagoya University Venture (April 2026)'),
                ('Divisions', 'XENCE Architecture Studio (design) / XENCE Engineering (construction, since June 2026)'), ('Contact', '<a href="mailto:info@xencegroup.com">info@xencegroup.com</a> / <a href="' + pre + '/contact/">contact form</a>')]
        hist = [('Jan 2022', 'XENCE founded (as a godo kaisha)', None), ('Mar 2023', 'Registered as a first-class architect office', None), ('Nov 2024', 'Excellence Award at the 36th Technical Research Presentation for a metal 3D-printed joint', '241120'),
                ('Sep 2025', 'Circular Timber Greenhouse wins the Japan Wood Design Award 2025 and the Good Design Award 2025', '251001'), ('Jan 2026', 'Reorganised as XENCE Inc.; new corporate identity', '260101'),
                ('Jan 2026', 'Dairei Kogyo Award, Hyper-Interdisciplinary Conference Aichi Forum 2026', '260116'), ('Apr 2026', 'Certified as a Nagoya University Venture', '260407'),
                ('Jun 2026', 'Circular Timber Greenhouse™ wins the Red Dot Design Award 2026, Urban Design', '260602'), ('Jun 2026', 'XENCE Engineering, a construction division, launches', '260616'),
                ('Jun 2026', 'Selected for an Aichi Prefecture innovation grant', '260630'), ('Oct 2026', 'Timber traceability (Product Passport) trial begins at Daikanyama T-SITE', '9LhNPbQ0')]
        media = [('Nov 2025', 'MAINTAINABLE (in Japanese)', 'https://maintainable.jp/circular/xence/26/11/2025/'), ('Dec 2025', 'AXIS web (in Japanese)', 'https://www.axismag.jp/posts/2025/12/688378.html'), ('Dec 2025', 'Nikkei xTECH', '251220'), ('Mar 2026', 'Chukyo TV “Apude no Mori”', 'zNSZMKlS'), ('Jun 2026', 'MAINTAINABLE — Red Dot award (in Japanese)', 'https://maintainable.jp/circular/xence-circular-wooden-greenhouse-red-dot-design-award-2026/18/06/2026/'), ('Jul 2026', 'Nikkan Mokuzai Shimbun', '9VckaqYJ')]
        h1, lead, h_hist, h_media = 'Company', 'XENCE is a Nagoya University venture that turns the timber construction leaves behind into architecture with digital technology. We design, build and operate as one continuous service, so materials keep circulating.', 'History', 'Media'
        team = '<p class="lead">Meet the team in <a href="/en/#studio" style="text-decoration:underline;text-underline-offset:3px">People</a> on the home page.</p>'
    li = lambda d, t, i: f'<li><span class="en">{d}</span><span>' + (f'<a href="{i}" target="_blank" rel="noopener">{t} ↗</a>' if i and i.startswith('http') else f'<a href="{nl(i)}">{t}</a>' if i and i in N else t) + '</span></li>'
    body = (f'<main><p class="eyebrow en">ABOUT XENCE</p><h1 class="en">{h1}</h1><p class="lead">{lead}</p>'
            '<dl class="dl">' + ''.join(f'<dt>{a}</dt><dd>{b}</dd>' for a, b in rows) + '</dl>'
            f'<h2 class="sec">{h_hist}</h2><ul class="tl">' + ''.join(li(*x) for x in hist) + '</ul>'
            f'<h2 class="sec">{h_media}</h2><ul class="tl">' + ''.join(li(*x) for x in media) + '</ul>' + team + '</main>')
    return shell(L, 'XENCE | ' + ('会社概要' if L == 'ja' else 'Company'), body, '/company/')

def projects_index(L):
    pre = T[L]['pre']; D = _app_data(L)
    cards = ''.join(f'<a href="{pre}/projects/{SLUG[p["id"]]}/"><img src="{p["img"]}" alt="{p["title"]}" loading="lazy"><span class="n en">{i+1:03d} · {p["type"]}</span><span class="t">{p["title"]}</span><span class="m">' + ' · '.join(x for x in [_clean(p['place']), p['year'], p['status']] if x) + '</span></a>' for i, p in enumerate(D['projects']))
    lead = 'XENCEが設計・施工・運営に関わったプロジェクト。家具から温室、建築、素材、施設運営まで。' if L == 'ja' else 'Projects XENCE has designed, built or runs — from furniture and greenhouses to architecture, materials and facility operation.'
    body = f'<main><p class="eyebrow en">PROJECT INDEX</p><h1 class="en">Projects</h1><p class="lead">{lead}</p><div class="pgrid">{cards}</div></main>'
    return shell(L, 'XENCE | ' + ('プロジェクト' if L == 'ja' else 'Projects'), body, '/projects/')

_DETAIL = None
def _detail():
    global _DETAIL
    if _DETAIL is None:
        _DETAIL = _json.load(open(os.path.join(root, 'src/projects_detail.json'), encoding='utf-8'))
    return _DETAIL

def project(L, i):
    pre = T[L]['pre']; D = _app_data(L); P = D['projects']; p = P[i]; N = _news()
    X = _detail().get(p['id']); x = X[L] if X else {}
    lab = ['種類', '素材', '技術', '場所', '年', '状況', '協働'] if L == 'ja' else ['Type', 'Material', 'Technology', 'Location', 'Year', 'Status', 'Partners']
    vals = [p['type'], p['input'], p['tech'], p['place'], p['year'], p['status'], x.get('partners', '')]
    meta = ''.join(f'<span>{a}</span><span>{_clean(v)}</span>' for a, v in zip(lab, vals) if _clean(v))
    lead = f'<p>{_clean(p["desc"])}</p>' + (f'<p>{x["lead2"]}</p>' if x.get('lead2') else '')
    pse = ('<section class="pse">' + ''.join(f'<div><span class="n en">{k+1:02d}</span><h3>{h}</h3><p>{t}</p></div>' for k, (h, t) in enumerate(x['pse'])) + '</section>') if x.get('pse') else ''
    gal = ''
    if X and X.get('gallery'):
        gal = ('<h2 class="sec">' + ('写真と図' if L == 'ja' else 'Images') + '</h2><div class="pgal">' +
               ''.join(f'<figure{" class=\"w\"" if w else ""}><img src="/assets/projects/{f}" alt="{cj if L == "ja" else ce}" loading="lazy"><figcaption>{cj if L == "ja" else ce}</figcaption></figure>' for f, cj, ce, w in X['gallery']) + '</div>')
    vid = ''
    if X and X.get('videos'):
        vid = ('<h2 class="sec">' + ('動画' if L == 'ja' else 'Video') + '</h2><div class="pvid">' +
               ''.join(f'<video src="{v}" controls muted playsinline preload="metadata"></video>' for v in X['videos']) + '</div>')
    rel = [N[x_] for x_ in REL.get(p['id'], []) if x_ in N]
    rows = [f'<a href="{pre}/news/?id={n["id"]}"><span class="en" style="color:#A9A69F;margin-right:16px">{n["date"]}</span>{(n["en"] or n["ja"]) if L == "en" else n["ja"]}</a>' for n in rel]
    rows += [f'<a href="{u}" target="_blank" rel="noopener">{t}<span class="ext">↗</span></a>' for t, u in x.get('links', [])]
    relh = ('<h2 class="sec">' + ('関連ニュース・リンク' if L == 'ja' else 'News & links') + '</h2><div class="rel" style="margin-bottom:96px">' + ''.join(rows) + '</div>') if rows else ''
    prv, nxt = P[i - 1], P[(i + 1) % len(P)]
    body = (f'<main><p class="eyebrow en"><a href="{pre}/projects/">PROJECT INDEX</a> · {i+1:03d}</p><h1 style="font-size:clamp(34px,4.6vw,68px);line-height:1.25">{p["title"]}</h1>'
            f'<img class="phero" src="{p["img"]}" alt="{p["title"]}">'
            f'<div class="pbody"><div>{lead}<a class="cta2" href="{pre}/contact/?type=build">' + ('このプロジェクトについて問い合わせる' if L == 'ja' else 'Ask us about this project') + '</a></div>'
            f'<div class="meta">{meta}</div></div>{pse}{gal}{vid}{relh}'
            f'<nav class="pn"><a href="{pre}/projects/{SLUG[prv["id"]]}/">← {prv["title"]}</a><a href="{pre}/projects/{SLUG[nxt["id"]]}/">{nxt["title"]} →</a></nav></main>')
    return shell(L, 'XENCE | ' + p['title'], body, f'/projects/{SLUG[p["id"]]}/')

# ---------------------------------------------------------------- research (/research/)
# Data: src/research.json. Index is sortable / filterable in the browser; each report gets a static page.
RCSS = '''<style>
.rctl{display:flex;flex-wrap:wrap;gap:14px 28px;align-items:center;border-top:1px solid #fff;padding:22px 0;margin:0 0 40px}
.rctl .q{flex:1 1 240px;min-width:200px;background:transparent;border:0;border-bottom:1px solid #555;color:#fff;font:inherit;font-size:15px;padding:8px 0;outline:none;border-radius:0}
.rctl .q:focus{border-color:#fff}.rctl .q::placeholder{color:#8a877f}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{font:inherit;font-size:13px;font-weight:600;background:transparent;color:#D8D6D1;border:1px solid #444;border-radius:999px;padding:8px 14px;cursor:pointer;transition:background .2s,color .2s,border-color .2s}
.chip:hover{border-color:#fff;color:#fff;background:transparent}
.chip[aria-pressed="true"]{background:#fff;color:#000;border-color:#fff}
.chip .c{color:#8a877f;margin-left:6px;font-weight:500}.chip[aria-pressed="true"] .c{color:#555}
.rsel{display:flex;gap:10px;align-items:center;font-size:13px;color:#A9A69F}
.rsel select{font:inherit;font-size:14px;font-weight:600;color:#fff;background:#000;border:1px solid #444;border-radius:999px;padding:8px 34px 8px 14px;appearance:none;-webkit-appearance:none;cursor:pointer;background-image:linear-gradient(45deg,transparent 50%,#fff 50%),linear-gradient(135deg,#fff 50%,transparent 50%);background-position:calc(100% - 18px) 52%,calc(100% - 13px) 52%;background-size:5px 5px;background-repeat:no-repeat}
.rsel select:hover,.rsel select:focus{border-color:#fff;outline:none}
.seg{display:inline-flex;border:1px solid #444;border-radius:999px;padding:3px}
.seg button{font:inherit;font-size:13px;font-weight:600;background:transparent;color:#A9A69F;border:0;border-radius:999px;padding:7px 14px;cursor:pointer}
.seg button:hover{color:#fff;background:transparent;opacity:1}
.seg button[aria-pressed="true"]{background:#fff;color:#000}
.rlist.rl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:56px 28px}
.rcard{display:block;color:#fff}.rcard:hover{color:#fff}
.rcard .im{display:block;aspect-ratio:16/9;background:#0b0b0b;overflow:hidden}
.rcard img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s}
.rcard:hover img{transform:scale(1.03)}
.rcard .n{display:block;margin-top:18px;font-size:12px;color:#FF5528;letter-spacing:.14em}
.rcard .t{display:block;margin-top:8px;font-size:20px;font-weight:800;line-height:1.55}
.rcard .tg{display:block;margin-top:12px;font-size:12.5px;color:#A9A69F;line-height:1.8}
.rcard .row,.rcard .ttl{display:none}
.rlist.rl-list{border-top:1px solid #333}
.rlist.rl-list .rcard{display:grid;grid-template-columns:72px 120px minmax(0,1fr) minmax(0,260px) 28px;gap:24px;align-items:baseline;padding:22px 0;border-bottom:1px solid #333;transition:background .3s}
.rlist.rl-list .rcard:hover{background:#151514}
.rlist.rl-list .im,.rlist.rl-list .n,.rlist.rl-list .t,.rlist.rl-list .tg{display:none}
.rlist.rl-list .row{display:contents}
.rlist.rl-list .row span{font-size:14px;color:#A9A69F}
.rlist.rl-list .row .ttl{display:block;font-size:17px;color:#fff;font-weight:700;line-height:1.6}
.rlist.rl-list .row .ar{color:#FF5528}
.empty{color:#8a877f;padding:32px 0}
.rhero{position:relative;margin:0 0 20px;background:#000}
.rhero canvas{display:block;width:100%;aspect-ratio:16/9;height:auto}
.rcap{font-size:13px;color:#A9A69F;line-height:1.8;margin:0 0 64px;max-width:860px}
.rtag{font-size:clamp(18px,1.8vw,24px);line-height:1.8;font-weight:700;margin:-8px 0 56px;max-width:900px}
.rbody{display:grid;grid-template-columns:minmax(0,2fr) minmax(280px,1fr);gap:72px;border-top:1px solid #fff;padding-top:44px;margin-bottom:104px}
.rbody h2{font-size:13px;letter-spacing:.22em;color:#A9A69F;font-weight:600;margin:0 0 20px}
.rbody p{margin:0 0 1.5em;font-size:16.5px;line-height:2.05;color:#E8E6E1}
.fnd{list-style:none;margin:8px 0 0;padding:0;counter-reset:f}
.fnd li{counter-increment:f;display:grid;grid-template-columns:44px minmax(0,1fr);padding:20px 0;border-top:1px solid #333;font-size:15.5px;line-height:1.95;color:#D8D6D1}
.fnd li::before{content:counter(f,decimal-leading-zero);font-family:Montserrat,sans-serif;font-size:12px;color:#FF5528;padding-top:4px}
.fnd b{display:block;color:#fff;font-size:17px;margin-bottom:4px}
.rside .dlb{display:flex;flex-direction:column;gap:12px;margin:0 0 36px}
.btn{display:flex;justify-content:space-between;align-items:center;gap:16px;border-radius:999px;padding:16px 24px;font-size:15px;font-weight:700;border:1px solid #fff;transition:background .2s,color .2s}
.btn small{font-weight:500;font-size:12px;opacity:.75}
.btn.p{background:#fff;color:#000}.btn.p:hover{background:#D8D6D1;color:#000;border-color:#D8D6D1}
.btn.s{background:transparent;color:#fff}.btn.s:hover{background:#fff;color:#000}
.rmeta{display:grid;grid-template-columns:96px minmax(0,1fr);row-gap:14px;column-gap:12px;font-size:14px;line-height:1.7;margin:0 0 36px}
.rmeta span:nth-child(odd){color:#A9A69F}
.cite{border:1px solid #333;padding:18px 20px;font-size:13px;line-height:1.8;color:#D8D6D1}
.cite button{margin-top:12px;font-size:12.5px;padding:8px 16px;background:transparent;color:#fff;border:1px solid #555}
.cite button:hover{border-color:#fff;background:#fff;color:#000;opacity:1}
.notice{border-top:1px solid #333;margin:0 0 64px;padding-top:20px;max-width:920px;font-size:12px;line-height:1.9;color:#8a877f}.notice b{display:block;color:#D8D6D1;font-size:12.5px;margin-bottom:6px}.notice ul{margin:0;padding-left:1.1em}.notice a{color:#D8D6D1}
.figs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #fff;margin:0 0 104px}
.figs div{padding:32px 28px 36px 0;border-bottom:1px solid #333}
.figs b{display:block;font-family:Montserrat,sans-serif;font-size:clamp(40px,4.4vw,64px);font-weight:800;line-height:1.05;letter-spacing:-.01em}
.figs b small{font-size:.34em;font-weight:700;margin-left:6px;letter-spacing:0;color:#FF5528}
.figs p{margin:14px 0 8px;font-size:14px;line-height:1.85;color:#D8D6D1;max-width:340px}
.figs i{font-style:normal;font-size:12px;color:#8a877f}
.toc{list-style:none;margin:0 0 104px;padding:0;border-top:1px solid #fff;columns:2;column-gap:56px}
.toc li{break-inside:avoid;display:grid;grid-template-columns:44px minmax(0,1fr);padding:16px 0;border-bottom:1px solid #333;font-size:15px}
.toc li span{color:#FF5528;font-family:Montserrat,sans-serif;font-size:13px}
@media (max-width:860px){
 .rlist.rl-grid{grid-template-columns:1fr}
 .rlist.rl-list .rcard{grid-template-columns:44px minmax(0,1fr) 20px;gap:6px 12px}
 .rlist.rl-list .row .d,.rlist.rl-list .row .th{display:none}
 .rbody{grid-template-columns:1fr;gap:48px}
 .rbody .rside{order:-1}
 .figs{grid-template-columns:1fr}
 .toc{columns:1}
}
</style>'''

def _research():
    return _json.load(open(os.path.join(root, 'src/research.json'), encoding='utf-8'))

def _rdate(d, L):
    y, m, dd = d.split('-')
    return f'{y}年{int(m)}月{int(dd)}日' if L == 'ja' else f'{int(dd)} {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][int(m)-1]} {y}'

def _rmeta(L, title, desc, path, img, ld=None):
    E = html.escape
    url = 'https://xencegroup.com' + ('/en' if L == 'en' else '') + path
    ldh = ('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>') if ld else ''
    return (ldh + f'<meta name="description" content="{E(desc)}"><link rel="canonical" href="{url}">'
            f'<link rel="alternate" hreflang="ja" href="https://xencegroup.com{path}"><link rel="alternate" hreflang="en" href="https://xencegroup.com/en{path}"><link rel="alternate" hreflang="x-default" href="https://xencegroup.com{path}">'
            f'<meta property="og:type" content="article"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">'
            f'<meta property="og:url" content="{url}"><meta property="og:image" content="https://xencegroup.com{img}"><meta name="twitter:card" content="summary_large_image">\n' + RCSS)

def research_index(L):
    pre = T[L]['pre']; R = _research(); TH = R['themes']; E = html.escape
    reps = R['reports']
    used = {}
    for r in reps:
        for k in r['themes']: used[k] = used.get(k, 0) + 1
    chips = (f'<button class="chip" type="button" data-th="" aria-pressed="true">' + ('すべて' if L == 'ja' else 'All') + f'<span class="c">{len(reps)}</span></button>' +
             ''.join(f'<button class="chip" type="button" data-th="{k}" aria-pressed="false">{E(TH[k][L])}<span class="c">{n}</span></button>' for k, n in used.items()))
    cards = ''
    for r in reps:
        c = r[L]; th = ' · '.join(TH[k][L] for k in r['themes'])
        pdf = r['pdf'][L]
        cards += (f'<a class="rcard" href="{pre}/research/{r["slug"]}/" data-no="{r["no"]}" data-date="{r["date"]}" data-title="{E(c["title"])}" data-th="{" ".join(r["themes"])}" data-text="{E((c["title"] + " " + c["tagline"] + " " + th).lower())}">'
                  f'<span class="im"><img src="{r["still"].format(lang=L)}" alt="" loading="lazy"></span>'
                  f'<span class="n en">No.{r["no"]} · {r["date"].replace("-", ".")} · {pdf["pages"]}p</span><span class="t">{E(c["title"])}</span><span class="tg">{E(th)}</span>'
                  f'<span class="row"><span class="en">No.{r["no"]}</span><span class="d en">{r["date"].replace("-", ".")}</span><span class="ttl">{E(c["title"])}</span><span class="th">{E(th)}</span><span class="ar en">→</span></span></a>')
    J = dict(ja=dict(q='キーワードで探す', sort='並び順', new='新しい順', old='古い順', no='番号順', ttl='タイトル順', grid='カード', list='一覧', empty='条件に合うレポートはありません。',
                     lead='XENCEが独自に調べ、公表する調査レポート。建築と地域資源の循環に関わるテーマを、数字と事例で整理しています。PDFは登録なしで無料でダウンロードできます。'),
             en=dict(q='Search', sort='Sort', new='Newest', old='Oldest', no='Number', ttl='Title', grid='Cards', list='List', empty='No reports match.',
                     lead='Independent research published by XENCE on architecture and the circulation of local resources, built on figures and case studies. All PDFs are free to download, no sign-up needed.'))[L]
    body = (f'<main><p class="eyebrow en">XENCE RESEARCH</p><h1 class="en">Research</h1><p class="lead">{J["lead"]}</p>'
            f'<div class="rctl"><input class="q" type="search" placeholder="{J["q"]}" aria-label="{J["q"]}"><div class="chips" role="group">{chips}</div>'
            f'<label class="rsel">{J["sort"]}<select id="rsort"><option value="new">{J["new"]}</option><option value="old">{J["old"]}</option><option value="no">{J["no"]}</option><option value="title">{J["ttl"]}</option></select></label>'
            f'<div class="seg" role="group"><button type="button" data-v="grid" aria-pressed="true">{J["grid"]}</button><button type="button" data-v="list" aria-pressed="false">{J["list"]}</button></div></div>'
            f'<div class="rlist rl-grid" id="rlist">{cards}</div><p class="empty" id="rempty" hidden>{J["empty"]}</p></main>')
    script = '''<script>
(() => {
  const list = document.getElementById('rlist'), cards = [...list.children], q = document.querySelector('.rctl .q'), sel = document.getElementById('rsort');
  const chips = [...document.querySelectorAll('.chip')], seg = [...document.querySelectorAll('.seg button')], empty = document.getElementById('rempty');
  const P = new URLSearchParams(location.search);
  let st = { q: P.get('q') || '', th: P.get('theme') || '', sort: P.get('sort') || 'new', view: P.get('view') || 'grid' };
  const cmp = { new: (a, b) => b.dataset.date.localeCompare(a.dataset.date), old: (a, b) => a.dataset.date.localeCompare(b.dataset.date),
    no: (a, b) => a.dataset.no.localeCompare(b.dataset.no), title: (a, b) => a.dataset.title.localeCompare(b.dataset.title, document.documentElement.lang) };
  const apply = () => {
    const qq = st.q.trim().toLowerCase(); let n = 0;
    cards.sort(cmp[st.sort] || cmp.new).forEach((c) => {
      const ok = (!st.th || c.dataset.th.split(' ').includes(st.th)) && (!qq || c.dataset.text.includes(qq));
      c.hidden = !ok; if (ok) n++; list.appendChild(c);
    });
    empty.hidden = n > 0;
    list.className = 'rlist ' + (st.view === 'list' ? 'rl-list' : 'rl-grid');
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.th === st.th)));
    seg.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === st.view)));
    q.value = st.q; sel.value = st.sort;
    const u = new URLSearchParams(); if (st.q) u.set('q', st.q); if (st.th) u.set('theme', st.th); if (st.sort !== 'new') u.set('sort', st.sort); if (st.view !== 'grid') u.set('view', st.view);
    history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : ''));
  };
  q.addEventListener('input', () => { st.q = q.value; apply(); });
  sel.addEventListener('change', () => { st.sort = sel.value; apply(); });
  chips.forEach((c) => c.addEventListener('click', () => { st.th = c.dataset.th; apply(); }));
  seg.forEach((b) => b.addEventListener('click', () => { st.view = b.dataset.v; apply(); }));
  apply();
})();
</script>'''
    title = 'XENCE | Research'
    return shell(L, title, body, '/research/', script, _rmeta(L, title, J['lead'], '/research/', reps[0]['still'].format(lang=L) if reps else '/assets/poster_d_v3.jpg'))

def _report_ld(L, r, c, title, desc, path):
    S = 'https://xencegroup.com'; pre = '/en' if L == 'en' else ''; url = S + pre + path
    org = {'@type': 'Organization', '@id': S + '/#org', 'name': 'XENCE' if L == 'en' else '株式会社XENCE', 'url': S + '/', 'logo': S + '/assets/apple-touch-icon_x2026.png'}
    author = {'@type': 'Person', 'name': 'Kotaro Ozawa' if L == 'en' else '小澤巧太郎',
              'jobTitle': 'CEO, XENCE Inc.; registered first-class architect' if L == 'en' else '株式会社XENCE 代表取締役CEO、一級建築士', 'worksFor': {'@id': S + '/#org'}}
    pdfs = [{'@type': 'MediaObject', 'contentUrl': S + r['pdf'][k]['href'], 'encodingFormat': 'application/pdf', 'inLanguage': k, 'name': r['pdf'][k]['name']} for k in ('ja', 'en')]
    rep = {'@type': 'Report', '@id': url + '#report', 'url': url, 'mainEntityOfPage': url, 'name': c['title'], 'headline': c['title'][:110],
           'alternativeHeadline': c['tagline'], 'description': desc, 'abstract': c['purpose'], 'inLanguage': L,
           'reportNumber': 'XENCE Research Report No.' + r['no'], 'datePublished': r['date'], 'dateModified': r['date'],
           'author': author, 'publisher': {'@id': S + '/#org'}, 'copyrightHolder': {'@id': S + '/#org'}, 'copyrightYear': int(r['date'][:4]),
           'isAccessibleForFree': True, 'image': S + r['still'].format(lang=L), 'encoding': pdfs,
           'workTranslation' if L == 'ja' else 'translationOfWork': {'@id': S + ('/en' if L == 'ja' else '') + path + '#report'}}
    if c.get('keywords'): rep['keywords'] = ', '.join(c['keywords'])
    crumbs = {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'XENCE', 'item': S + pre + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': 'Research', 'item': S + pre + '/research/'},
        {'@type': 'ListItem', 'position': 3, 'name': c['short'], 'item': url}]}
    return {'@context': 'https://schema.org', '@graph': [rep, crumbs, org]}


def research_page(L, i):
    pre = T[L]['pre']; R = _research(); TH = R['themes']; E = html.escape
    r = R['reports'][i]; c = r[L]; o = 'en' if L == 'ja' else 'ja'
    J = dict(ja=dict(dl='PDFをダウンロード', other='English version', p='ページ', sum='要旨', purpose='目的', method='方法', find='主な知見', figs='数字で見る', toc='目次',
                     date='発行', ed='版', author='調査・執筆', th='テーマ', lang='言語', cite='引用するとき', copy='引用文をコピー', copied='コピーしました', back='← Research 一覧へ',
                     ask='このテーマについて相談する', langv='日本語（英語版あり）'),
             en=dict(dl='Download PDF', other='日本語版', p='pages', sum='Summary', purpose='Purpose', method='Method', find='Key findings', figs='At a glance', toc='Contents',
                     date='Published', ed='Edition', author='Author', th='Themes', lang='Language', cite='How to cite', copy='Copy citation', copied='Copied', back='← All research',
                     ask='Talk to us about this topic', langv='English (Japanese also available)'))[L]
    a, b = r['pdf'][L], r['pdf'][o]
    th = ' · '.join(TH[k][L] for k in r['themes'])
    fnd = ''.join(f'<li><div><b>{E(h)}</b>{E(t)}</div></li>' for h, t in c['findings'])
    figs = ''.join(f'<div><b>{E(v)}<small>{E(u)}</small></b><p>{E(d)}</p><i>{E(s)}</i></div>' for v, u, d, s in c['figures'])
    toc = ''.join(f'<li><span>{k+1:02d}</span>{E(x)}</li>' for k, x in enumerate(c['toc']))
    body = (f'<main><p class="eyebrow en"><a href="{pre}/research/">XENCE RESEARCH</a> · No.{r["no"]} · {r["date"].replace("-", ".")}</p>'
            f'<h1 style="font-size:clamp(30px,4vw,60px);line-height:1.35;max-width:1200px">{E(c["title"])}</h1>'
            f'<p class="rtag">{E(c["tagline"])}</p>'
            f'<div class="rhero"><canvas id="rfield" role="img" aria-label="{E(c["caption"])}"></canvas></div><p class="rcap">{E(c["caption"])}</p>'
            f'<div class="rbody"><div><h2 class="en">{J["sum"].upper() if L == "en" else J["sum"]}</h2>'
            f'<p><b style="color:#fff">{J["purpose"]}</b>　{E(c["purpose"])}</p><p><b style="color:#fff">{J["method"]}</b>　{E(c["method"])}</p>'
            f'<h2 style="margin-top:48px">{J["find"]}</h2><ol class="fnd">{fnd}</ol></div>'
            f'<aside class="rside"><div class="dlb">'
            f'<a class="btn p" href="{a["href"]}" download="{E(a["name"])}">{J["dl"]}<small class="en">PDF · {a["pages"]} {J["p"]} · {a["size"]}</small></a>'
            + (f'<a class="btn s" href="{pre}/research/{r["slug"]}/report/">' + ('ウェブで全文を読む' if L == 'ja' else 'Read the full report online') + '</a>' if os.path.exists(os.path.join(root, ('en/' if L == 'en' else '') + f'research/{r["slug"]}/report/index.html')) else '') +
            f'<a class="btn s" href="{b["href"]}" download="{E(b["name"])}">{J["other"]}<small class="en">PDF · {b["pages"]}p · {b["size"]}</small></a></div>'
            f'<div class="rmeta"><span>{J["date"]}</span><span>{_rdate(r["date"], L)}</span><span>{J["ed"]}</span><span>{E(r["edition"][L])}</span>'
            f'<span>{J["author"]}</span><span>{E(c["author"])}</span><span>{J["th"]}</span><span>{E(th)}</span></div>'
            f'<div class="cite"><b style="display:block;color:#fff;margin-bottom:6px">{J["cite"]}</b><span id="citetx">{E(c["cite"])}</span><br><button type="button" id="citebtn">{J["copy"]}</button></div>'
            f'</aside></div>'
            f'<h2 class="sec">{J["figs"]}</h2><div class="figs">{figs}</div>'
            f'<h2 class="sec">{J["toc"]}</h2><ol class="toc">{toc}</ol>'
            f'<div style="display:flex;flex-wrap:wrap;gap:16px;margin-bottom:96px"><a class="btn p" style="display:inline-flex" href="{a["href"]}" download="{E(a["name"])}">{J["dl"]}</a>'
            f'<a class="btn s" style="display:inline-flex" href="{pre}/contact/?type=partner">{J["ask"]}</a></div>'
            + _notice(L, c, r, pre) +
            f'<a class="back" href="{pre}/research/">{J["back"]}</a></main>')
    if r.get('nocap'):  # the motion speaks for itself; caption stays as the canvas's aria-label
        import re as _re; body = _re.sub(r'<p class="rcap">.*?</p>', '', body, count=1)
    script = f'''<script type="module">
import {{ SCENES }} from '/lib/heatfield.js';
const cv = document.getElementById('rfield');
(SCENES['{r["scene"]}'] || SCENES.heat)(cv, {{ lang: '{L}' }});
const b = document.getElementById('citebtn');
b.addEventListener('click', async () => {{ try {{ await navigator.clipboard.writeText(document.getElementById('citetx').textContent); b.textContent = '{J["copied"]}'; }} catch (e) {{}} }});
</script>'''
    title = c.get('seo_title') or f'XENCE Research No.{r["no"]} | {c["short"]}'
    desc = c.get('seo_desc') or (c['tagline'] + ' ' + c['purpose'])[:160]
    path = f'/research/{r["slug"]}/'
    return shell(L, E(title), body, path, script, _rmeta(L, title, desc, path, r['still'].format(lang=L), _report_ld(L, r, c, title, desc, path)))


def _notice(L, c, r, pre):
    E = html.escape
    d = _rdate(r["date"], L)
    if L == 'ja':
        items = ['本レポートは株式会社XENCEが独自に行った調査をまとめたものです。無償で公開しており、レポートの販売等による収益は得ていません。なお、XENCEは本レポートのテーマに関連する建築等の事業を行っています。',
                 '調査・執筆の過程でAIを活用しています。主要な数値は一次資料で確認していますが、誤りや古い情報が含まれる可能性があります。お気づきの点は<a href="' + pre + '/contact/">お問い合わせフォーム</a>からお知らせください。',
                 '数値は前提を置いた試算を含み、税務・法律・投資の助言ではありません。実際の判断にあたっては専門家にご確認ください。',
                 '本レポートの利用により生じたいかなる損害についても、株式会社XENCEは責任を負いません。',
                 '本文の引用は、出典（' + E(c["cite"]).replace('出典：', '') + '）を明記すれば自由に行えます。図表の転載・改変、商用の資料への掲載は、事前に<a href="' + pre + '/contact/">お問い合わせフォーム</a>からご連絡ください。',
                 f'© {r["date"][:4]} XENCE Inc.']
        head = '本レポートについて'
    else:
        items = ['This report summarises research carried out independently by XENCE Inc. It is published free of charge, and XENCE earns no revenue from selling it. XENCE does, however, run architecture and related businesses connected to its subject.',
                 'AI was used in the research and writing. Key figures were checked against primary sources, but the report may contain errors or outdated information. Please tell us of any through our <a href="' + pre + '/contact/">contact form</a>.',
                 'Figures include estimates based on stated assumptions and are not tax, legal or investment advice. Consult qualified advisers before acting.',
                 'XENCE Inc. accepts no liability for any loss or damage arising from the use of this report.',
                 'You are free to quote from the text provided you credit the source (' + E(c["cite"]).replace('Source: ', '') + '). Please contact us through our <a href="' + pre + '/contact/">contact form</a> before reproducing or adapting figures and tables, or using them in commercial materials.',
                 f'© {r["date"][:4]} XENCE Inc.']
        head = 'About this report'
    return '<div class="notice"><b>' + head + '</b><ul>' + ''.join('<li>' + x + '</li>' for x in items) + '</ul></div>'


def write_extra():
    for L in ('ja', 'en'):
        base = os.path.join(root, '' if L == 'ja' else 'en')
        pages = [('company', company(L)), ('projects', projects_index(L))] + [(f'projects/{SLUG[p["id"]]}', project(L, i)) for i, p in enumerate(_app_data(L)['projects'])] + [('research', research_index(L))] + [(f'research/{r["slug"]}', research_page(L, i)) for i, r in enumerate(_research()['reports'])]
        for rel, html_ in pages:
            d = os.path.join(base, rel); os.makedirs(d, exist_ok=True)
            open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html_)
            print(os.path.relpath(os.path.join(d, 'index.html'), root))
write_extra()
