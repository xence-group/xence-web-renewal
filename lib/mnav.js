// Mobile menu for xencegroup.com
// Adds a menu button to the right end of the header on narrow screens and opens
// a full-screen section index. Works on the Preact top pages and the static sub
// pages without touching their markup: the button and panel live in <body>.
(() => {
  if (window.__xnav) return;
  window.__xnav = 1;

  const path = location.pathname;
  const EN = path === '/en' || path.startsWith('/en/');
  const base = EN ? '/en/' : '/';
  const isTop = path === base || path === base + 'index.html';
  const BP = isTop ? 760 : 860; // same breakpoints as the existing header CSS

  const S = EN
    ? [['model', 'Model', 'Business model'], ['technology', 'Technology', 'Digital tools'], ['joints', 'Joints', 'Joinery and metal joints', 'technology/irregular-timber/'], ['configurator', 'Configurator', 'Design a greenhouse'], ['projects', 'Projects', 'Project index'], ['impact', 'Impact', 'In numbers'], ['growth', 'Investors', 'Why it lasts'], ['studio', 'People', 'Our team'], ['careers', 'Careers', 'Join us'], ['research', 'Research', 'Reports', 'research/']]
    : [['model', 'Model', 'ビジネスモデル'], ['technology', 'Technology', '技術'], ['joints', 'Joints', '継手・接合', 'technology/irregular-timber/'], ['configurator', 'Configurator', '温室を設計する'], ['projects', 'Projects', 'プロジェクト'], ['impact', 'Impact', '数字で見るXENCE'], ['growth', 'Investors', '投資家の方へ'], ['studio', 'People', 'メンバー'], ['careers', 'Careers', '採用'], ['research', 'Research', 'リサーチ', 'research/']];
  const P = EN
    ? [['news/', 'News'], ['company/', 'Company'], ['projects/', 'All projects']]
    : [['news/', 'News'], ['company/', '会社概要'], ['projects/', 'プロジェクト一覧']];

  // Same page in the other language
  const other = path.startsWith('/en/joinery/') ? '/technology/irregular-timber/' : EN ? (path.replace(/^\/en(\/|$)/, '/') || '/') : '/en' + (path === '/' ? '/' : path);

  const css = `
.xn-btn,.xn-pan{display:none}
@media (max-width:${BP}px){
html.xn-on header nav > a{display:none!important}
html.xn-on header{padding-right:calc(5vw + 44px)!important}
.xn-btn{display:flex;position:fixed;top:0;right:calc(5vw - 10px);z-index:60;width:44px;height:var(--xn-h,58px);align-items:center;justify-content:center;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;color:#fff}
.xn-btn i{position:absolute;left:12px;width:20px;height:1.5px;background:currentColor;transition:transform .28s cubic-bezier(.2,.7,.2,1),opacity .2s}
.xn-btn i:nth-child(1){transform:translateY(-4px)}.xn-btn i:nth-child(2){transform:translateY(4px)}
.xn-open .xn-btn i:nth-child(1){transform:rotate(45deg)}.xn-open .xn-btn i:nth-child(2){transform:rotate(-45deg)}
.xn-pan{display:block;position:fixed;inset:0;z-index:45;background:#000;padding:calc(var(--xn-h,58px) + 8px) 5vw calc(32px + env(safe-area-inset-bottom));overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;opacity:0;visibility:hidden;transition:opacity .22s,visibility 0s .22s;font-family:'Zen Kaku Gothic New',sans-serif;color:#fff}
.xn-open .xn-pan{opacity:1;visibility:visible;transition:opacity .22s}
.xn-pan a{color:inherit;text-decoration:none}
.xn-sec{list-style:none;margin:0;padding:0}
.xn-sec a{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:baseline;gap:0 10px;padding:15px 0;border-bottom:1px solid rgba(255,255,255,.1)}
.xn-sec .n{font-family:Montserrat,sans-serif;font-size:11px;font-weight:600;letter-spacing:.12em;color:#8a877f}
.xn-sec .t{font-family:Montserrat,sans-serif;font-size:22px;font-weight:700;letter-spacing:.01em;line-height:1.2}
.xn-sec .s{font-size:12px;color:#A9A69F;text-align:right}
.xn-sec a.on .n,.xn-sec a.on .t{color:#FF5528}
.xn-sec a:active .t{color:#FF5528}
.xn-sub{display:flex;flex-wrap:wrap;gap:10px 22px;margin:26px 0 0;font-family:Montserrat,sans-serif;font-size:13px;font-weight:600}
.xn-sub a{color:#A9A69F}
.xn-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:30px}
.xn-cta{display:inline-flex;align-items:center;gap:8px;background:#fff;color:#000!important;padding:14px 24px;border-radius:999px;font-family:Montserrat,sans-serif;font-size:13px;font-weight:700;letter-spacing:.04em}
.xn-cta b{color:#FF5528;font-weight:700}
.xn-lang{font-family:Montserrat,sans-serif;font-size:13px;font-weight:600;color:#8a877f}
.xn-lang .cur{color:#fff}
.xn-open .xn-pan .xn-sec li{animation:xnIn .34s cubic-bezier(.2,.7,.2,1) both}
@keyframes xnIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
}
@media (min-width:${BP + 1}px) and (max-width:${isTop ? 1160 : 960}px){header nav > a.xn-jt{display:none!important}}
@media (prefers-reduced-motion:reduce){.xn-btn i,.xn-pan{transition:none!important}.xn-pan .xn-sec li{animation:none!important}}`;

  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const pan = document.createElement('nav');
  pan.className = 'xn-pan';
  pan.id = 'xn-pan';
  pan.setAttribute('aria-label', EN ? 'Site menu' : 'サイトメニュー');
  pan.setAttribute('aria-hidden', 'true');
  pan.innerHTML =
    '<ul class="xn-sec">' +
    S.map((s, i) => `<li style="animation-delay:${40 + i * 25}ms"><a href="${s[3] ? base + s[3] : (isTop ? '' : base) + '#' + s[0]}"${s[3] && path.startsWith(base + s[3]) ? ' class="on"' : ''}${s[3] ? '' : ` data-id="${s[0]}"`}><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${s[1]}</span><span class="s">${s[2]}</span></a></li>`).join('') +
    '</ul>' +
    '<div class="xn-sub">' + P.map((p) => `<a href="${base}${p[0]}">${p[1]}</a>`).join('') + '</div>' +
    `<div class="xn-foot"><a class="xn-cta" href="${base}contact/">CONTACT <b>●</b></a>` +
    `<span class="xn-lang">${EN ? `<a href="${other}">JA</a> / <span class="cur">EN</span>` : `<span class="cur">JA</span> / <a href="${other}">EN</a>`}</span></div>`;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'xn-btn';
  btn.setAttribute('aria-controls', 'xn-pan');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', EN ? 'Open menu' : 'メニューを開く');
  btn.innerHTML = '<i></i><i></i>';

  const root = document.documentElement;
  let open = false;
  const set = (v) => {
    open = v;
    root.classList.toggle('xn-open', v);
    root.style.overflow = v ? 'hidden' : '';
    btn.setAttribute('aria-expanded', String(v));
    btn.setAttribute('aria-label', v ? (EN ? 'Close menu' : 'メニューを閉じる') : (EN ? 'Open menu' : 'メニューを開く'));
    pan.setAttribute('aria-hidden', String(!v));
    if (v) mark();
  };
  btn.addEventListener('click', () => set(!open));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { set(false); btn.focus(); } });

  // Section links on the top page: close first, then scroll (overflow lock blocks scrolling)
  pan.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const id = a.getAttribute('data-id');
    if (id && isTop) {
      const el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        set(false);
        history.replaceState(null, '', '#' + id);
        requestAnimationFrame(() => el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
        return;
      }
    }
    set(false);
  });

  // Highlight the section currently on screen
  const mark = () => {
    if (!isTop) return;
    let cur = '';
    const y = (window.innerHeight || 0) * 0.35;
    for (const s of S) { if (s[3]) continue; const el = document.getElementById(s[0]); if (el && el.getBoundingClientRect().top <= y) cur = s[0]; }
    pan.querySelectorAll('a[data-id]').forEach((a) => a.classList.toggle('on', a.getAttribute('data-id') === cur));
  };

  // Match the button height to the header so it sits centred in it
  const fit = () => {
    const hd = document.querySelector('header.site-head, body > header');
    if (hd && hd.offsetHeight) root.style.setProperty('--xn-h', hd.offsetHeight + 'px');
    if (open && window.innerWidth > BP) set(false);
  };

  const mount = () => {
    if (!document.querySelector('header.site-head nav, body > header nav')) return false;
    root.classList.add('xn-on');
    // Desktop header of the static pages: add Joints after Technology (the top pages have it in app.js)
    const te = [...document.querySelectorAll('body > header nav > a')].find((a) => a.textContent.trim() === 'Technology');
    if (!isTop && te && ![...te.parentNode.children].some((a) => /^Join/.test(a.textContent.trim()))) { const j = te.cloneNode(false); j.className = 'xn-jt'; j.href = base + 'technology/irregular-timber/'; j.textContent = 'Joints'; te.after(j); }
    document.body.appendChild(pan);
    document.body.appendChild(btn);
    fit();
    return true;
  };
  window.addEventListener('resize', fit, { passive: true });

  // The top pages render the header with Preact after this script runs
  const start = () => {
    if (mount()) return;
    const mo = new MutationObserver(() => { if (mount()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
