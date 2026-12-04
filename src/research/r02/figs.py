# XENCE Research No.02 — figures as SVG (ja / en), for the PDF.
# Colours: XENCE monotone + Orange #FF5528 (fūdo / the overlap), Blue #6964FF (measured terrain), Khaki #696660.
import math

OR, BL, KH, INK, Q, GRID = '#FF5528', '#6964FF', '#696660', '#111111', '#696660', '#D9D7D2'

T = {
 'venn': {
  'ja': dict(title='流域は、測る・定める・生きるの三つが重なるところに引ける',
    sub='橙：地形と暮らしの重なり＝風土としての流域。配置は筆者の解釈で、付録Aの符号化とは別',
    frame='外枠＝束ねる境界：問題や流れが引く（problemshed・foodshed）',
    a='地形として測る', asub='分水界・水文学・生態区分', b='制度として定める', bsub='法律・行政・計画', c='暮らしとして生きる（風土）',
    oa=['One Earth の', 'bioregion', '·エコリージョン'], ob=['行政区域', 'EFI Bioregions', '·CBD 空間計画'],
    ab=['!日本の法定流域', 'EU 流域管理区', 'IWRM', 'ridge to reef', '·制度としての流域'],
    ce=['#本報告の提案', '風土としての流域を', '制度と経済につなぐ', '·先例：輪中'],
    ac=['#風土としての流域', '谷の集落・用水', 'Berg・里山'], bc=['森里川海', '地域循環共生圏'],
    oc=['和辻『風土』', 'ベルクの通態', '·住民の認知地図'],
    note='日本では地形と制度は重なっている（上）。風土としての流域（左下）はまだ制度の外にあり、三つが重なる中央は提案である'),
  'en': dict(title='A catchment can be drawn where measuring, designating and living overlap',
    sub='Orange: terrain × livelihood = the fūdo-catchment. Placement is the author’s reading, separate from the coding in Appendix A',
    frame='Outer frame = convened boundaries drawn by problems or flows (problemsheds, foodsheds)',
    a='Measured as terrain', asub='Divides, hydrology, ecoregions', b='Designated by institutions', bsub='Law, administration, plans', c='Lived as fūdo',
    oa=['One Earth', 'bioregions', '·ecoregions'], ob=['Administrative', 'units', '·EFI · CBD plans'],
    ab=['!Japan’s statutory', '!catchment', 'EU basin district', 'IWRM · ridge to reef', '·catchment as institution'],
    ce=['#Our proposal', 'connect the fūdo-', 'catchment to institutions', '·precedent: wajū'],
    ac=['#fūdo-', '#catchment', 'valley hamlets', 'Berg, satoyama'], bc=['Mori-sato-', 'kawa-umi'],
    oc=['Watsuji’s Fūdo', 'Berque’s trajection', '·residents’ mental maps'],
    note='In Japan terrain and institution coincide (top). The fūdo-catchment (lower left) is still outside institutions; the centre is a proposal'),
 },
}


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def txt(x, y, s, size=12, fill=INK, weight=400, anchor='start'):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{weight}" text-anchor="{anchor}">{esc(s)}</text>'


def lines(x, y, arr, step=17, size=12, anchor='middle'):
    out = []
    for i, s in enumerate(arr):
        f, w, sz = INK, 400, size
        if s.startswith('#'): s, f, w, sz = s[1:], OR, 700, size + 1
        elif s.startswith('!'): s, w = s[1:], 700
        elif s.startswith('·'): s, f, sz = s[1:], Q, size - 1
        out.append(txt(x, y + i * step, s, sz, f, w, anchor))
    return ''.join(out)


def svg(h, body, font):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 {h}" width="100%" '
            f'style="font-family:{font}">{body}</svg>')


def venn(L, font):
    t = T['venn'][L]
    ax, ay, bx, by, cx, cy, r = 300, 250, 460, 250, 380, 385, 150
    b = []
    b.append(txt(24, 28, t['title'], 15, INK, 700))
    b.append(txt(24, 48, t['sub'], 10.5, Q))
    b.append(f'<rect x="16" y="64" width="728" height="520" rx="12" fill="none" stroke="{KH}" stroke-dasharray="4 4"/>')
    b.append(txt(32, 86, t['frame'], 10.5, Q))
    b.append(f'<defs><clipPath id="vA"><circle cx="{ax}" cy="{ay}" r="{r}"/></clipPath></defs>')
    b.append(f'<circle cx="{ax}" cy="{ay}" r="{r}" fill="{BL}" fill-opacity="0.07" stroke="{BL}" stroke-width="1.75"/>')
    b.append(f'<circle cx="{bx}" cy="{by}" r="{r}" fill="{KH}" fill-opacity="0.07" stroke="{KH}" stroke-width="1.5"/>')
    b.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{OR}" fill-opacity="0.16" clip-path="url(#vA)"/>')
    b.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="1.5"/>')
    b.append(txt(32, 118, t['a'], 13, BL, 700) + txt(32, 136, t['asub'], 10.5, Q))
    b.append(txt(728, 118, t['b'], 13, INK, 700, 'end') + txt(728, 136, t['bsub'], 10.5, Q, 400, 'end'))
    b.append(txt(cx, 560, t['c'], 13, INK, 700, 'middle'))
    b.append(lines(212, 204, t['oa'], 18))
    b.append(lines(548, 204, t['ob'], 18))
    b.append(lines(cx, 146, t['ab'], 17, 11.5))
    b.append(lines(cx, 270, t['ce'], 17, 11.5))
    b.append(lines(288, 338 if L == 'en' else 350, t['ac'], 15 if L == 'en' else 16, 11))
    b.append(lines(480, 350, t['bc'], 17, 11.5))
    b.append(lines(cx, 462, t['oc'], 18))
    b.append(txt(24, 608, t['note'], 10.5, Q))
    return svg(620, ''.join(b), font)


TR = {
 'ja': dict(title='流域には三つの顔がある。風土としての流域は、地形と暮らしの往復から生まれる',
   cards=[('地形としての流域', '分水界で囲まれた範囲', '知り方：測る', '誰が測っても同じ線'),
          ('制度としての流域', '法律が定めた管理の単位', '知り方：定める', '水循環基本法・流域治水'),
          ('風土としての流域', '地形と暮らしの重なり', '知り方：生きる', '住む人なしには描けない')],
   rownote='日本では地形と制度の流域はほぼ重なっている。風土としての流域は、まだ制度の外にある',
   panel='通態（ベルク）：地形と暮らしの往復が、何世代も積み重なった範囲',
   t1='地形・水', t2='尾根・谷・川・雨', l1='暮らし', l2='集落・田・用水・祭り',
   up='形づくる：谷が暮らしの範囲を決める', down='つくり変える：棚田・用水・堤・植林', mid='往復', mid2='何世代もくり返す',
   src='和辻『風土』（1935）、ベルク『風土の日本』（1988）をもとに筆者作成'),
 'en': dict(title='Three faces of a catchment: the fūdo-catchment grows from an exchange',
   cards=[('Catchment as terrain', 'Area enclosed by the divide', 'Known by measuring', 'Same line, whoever draws it'),
          ('Catchment as institution', 'Unit of management in law', 'Known by designating', 'Water Cycle Basic Act etc.'),
          ('Catchment as fūdo', 'Terrain and life overlapping', 'Known by living', 'Cannot be drawn without residents')],
   rownote='In Japan the terrain and institutional catchments nearly coincide. The fūdo-catchment is still outside institutions',
   panel='Trajection (Berque): the area where terrain and life have shaped each other for generations',
   t1='Terrain & water', t2='ridges, valleys, rivers, rain', l1='Livelihood', l2='hamlets, paddies, channels, festivals',
   up='shapes: the valley sets the bounds of life', down='remakes: terraces, channels, levees, forests', mid='exchange', mid2='over generations',
   src='Author’s diagram after Watsuji, Fūdo (1935) and Berque, Fūdo no Nihon (1988)'),
}


def trajection(L, font):
    t = TR[L]; b = [txt(24, 28, t['title'], 14.5 if L == 'en' else 15, INK, 700)]
    for i, c in enumerate(t['cards']):
        x = 24 + i * 248; main = i == 2
        b.append(f'<rect x="{x}" y="56" width="216" height="124" rx="10" fill="{OR if main else "none"}" fill-opacity="{0.10 if main else 1}" stroke="{OR if main else KH}" stroke-width="{2 if main else 1.2}"/>')
        b.append(txt(x + 16, 84, c[0], 13.5, BL if i == 0 else INK, 700))
        b.append(txt(x + 16, 110, c[1], 11.5)); b.append(txt(x + 16, 132, c[2], 11.5)); b.append(txt(x + 16, 154, c[3], 10.5, Q))
    b.append(txt(24, 204, t['rownote'], 10.5, Q))
    b.append(f'<path d="M628 180V228" stroke="{OR}" stroke-width="1.5" stroke-dasharray="4 4" fill="none"/><path d="M622 222L628 232L634 222Z" fill="{OR}"/>')
    b.append(f'<rect x="24" y="234" width="712" height="196" rx="10" fill="#F4F3F0" stroke="{KH}"/>')
    b.append(txt(40, 258, t['panel'], 12.5, INK, 700))
    b.append(f'<rect x="64" y="304" width="200" height="68" rx="8" fill="#fff" stroke="{BL}" stroke-width="1.5"/>')
    b.append(f'<rect x="496" y="304" width="200" height="68" rx="8" fill="#fff" stroke="{INK}" stroke-width="1.5"/>')
    b.append(txt(164, 332, t['t1'], 13, INK, 700, 'middle') + txt(164, 352, t['t2'], 10.5, Q, 400, 'middle'))
    b.append(txt(596, 332, t['l1'], 13, INK, 700, 'middle') + txt(596, 352, t['l2'], 10.5, Q, 400, 'middle'))
    b.append(f'<path d="M264 318Q380 270 496 318" fill="none" stroke="{KH}" stroke-width="1.3"/><path d="M486 310L497 319L484 322Z" fill="{KH}"/>')
    b.append(f'<path d="M496 360Q380 408 264 360" fill="none" stroke="{KH}" stroke-width="1.3"/><path d="M274 352L263 361L276 364Z" fill="{KH}"/>')
    b.append(txt(380, 284, t['up'], 11.5, INK, 400, 'middle') + txt(380, 418, t['down'], 11.5, INK, 400, 'middle'))
    b.append(txt(380, 336, t['mid'], 14, OR, 700, 'middle') + txt(380, 354, t['mid2'], 10.5, Q, 400, 'middle'))
    b.append(txt(24, 454, t['src'], 10.5, Q))
    return svg(466, ''.join(b), font)


CODES = [('jp', '22122100'), ('eu', '21122101'), ('iwrm', '21112111'), ('r2r', '22112211'), ('sale', '22201120'), ('berg', '12201120'),
         ('sepls', '12211220'), ('morisato', '12211221'), ('weaving', '11201221'), ('landscape', '11111221'), ('wri', '11111210'),
         ('cbd', '00111210'), ('bff', '11200122'), ('efi', '01110022'), ('oneearth', '10000201')]
NAMES = {
 'ja': ['日本の法定流域', 'EU 水枠組み指令', 'IWRM', 'Ridge to Reef', 'Sale（流域）', 'Berg & Dasmann', 'SEPLS／里山', '森里川海', 'Weaving Labs',
        'Landscape approach', 'WRI 1996', 'CBD Target 1', 'Financing Facilities', 'EFI Bioregions', 'One Earth'],
 'en': ['Japan’s statutory catchment', 'EU Water Framework Dir.', 'IWRM', 'Ridge to Reef', 'Sale (watershed)', 'Berg & Dasmann', 'SEPLS / satoyama',
        'Mori-sato-kawa-umi', 'Weaving Labs', 'Landscape approach', 'WRI 1996', 'CBD Target 1', 'Financing Facilities', 'EFI Bioregions', 'One Earth'],
}
HM = {
 'ja': dict(title='日本の法定流域は「水の統治」のまとまりに入り、bioregion 系とは離れている',
   sub='15概念の距離（0〜16、小さいほど近い・濃いほど近い）。並びは平均連結のクラスタ順',
   lg='枠：平均連結のまとまり。A 水の統治（1〜4）、B 暮らしと保全の地域（5〜12）、C 資金（13〜14）、One Earth（15）は単独',
   lg2='符号化は筆者一人による。まとまりは符号化に依存する記述で、概念の本質的な分類ではない'),
 'en': dict(title='Japan’s statutory catchment sits with water governance, apart from bioregional concepts',
   sub='Distance between 15 concepts (0–16; smaller and darker = closer). Ordered by average-linkage clustering',
   lg='Frames: clusters. A water governance (1–4), B living & conservation regions (5–12), C finance (13–14); One Earth (15) stands alone',
   lg2='Coded by the author alone. Clusters describe this coding, not an essential classification of the concepts'),
}


def heatmap(L, font):
    t = HM[L]; x0 = 232 if L == 'en' else 216; y0, s = 96, 32
    d = lambda a, b: sum(abs(int(p) - int(q)) for p, q in zip(a, b))
    b = [txt(24, 28, t['title'], 14.5 if L == 'en' else 15, INK, 700), txt(24, 48, t['sub'], 10.5, Q)]
    for i, (_, ca) in enumerate(CODES):
        for j, (_, cb) in enumerate(CODES):
            v = d(ca, cb); op = 0.05 + 0.6 * max(0, 12 - v) / 12
            col = '#fff' if op > 0.45 else INK
            b.append(f'<rect x="{x0 + j*s}" y="{y0 + i*s}" width="{s-2}" height="{s-2}" rx="3" fill="{INK}" fill-opacity="{op:.3f}"/>')
            b.append(txt(x0 + j*s + 15, y0 + i*s + 19, str(v), 10.5, col, 400, 'middle'))
        b.append(txt(24, y0 + i*s + 20, f'{i+1} {NAMES[L][i]}', 11.5, INK, 700 if i == 0 else 400))
        b.append(txt(x0 + i*s + 15, 86, str(i + 1), 10.5, Q, 400, 'middle'))
    for i0, n in [(0, 4), (4, 8), (12, 2), (14, 1)]:
        b.append(f'<rect x="{x0 + s*i0 - 3}" y="{y0 + s*i0 - 3}" width="{s*n + 4}" height="{s*n + 4}" rx="6" fill="none" stroke="{OR}" stroke-width="2"/>')
    b.append(txt(24, 610, t['lg'], 10.5, INK) + txt(24, 630, t['lg2'], 10.5, Q))
    return svg(644, ''.join(b), font)


SC = {
 'ja': dict(title='One Earth の bioregion は、平均で長良川流域の約360倍の広さ', sub='面積（km²、対数軸）。同じ bioregion という語でも、大きさの桁が二つ以上違う',
   names=['長良川流域', '岐阜県', '日本の国土', 'One Earth（平均）'], n1='One Earth の平均は日本の国土の約1.9倍。長良川流域は岐阜県の約5分の1。',
   n2='出典：One Earth「Bioregions」（平均陸域面積）、国土交通省（長良川流域）、国土地理院（県・国土面積）'),
 'en': dict(title='One Earth’s bioregions are, on average, about 360 times the Nagara catchment', sub='Area (km², log scale). The same word “bioregion” spans more than two orders of magnitude',
   names=['Nagara catchment', 'Gifu Prefecture', 'Japan', 'One Earth (mean)'], n1='One Earth’s mean is about 1.9 times Japan; the Nagara catchment is about a fifth of Gifu Prefecture.',
   n2='Sources: One Earth, “Bioregions” (mean land area); MLIT (Nagara); Geospatial Information Authority of Japan (prefecture, national area)'),
}


def scale(L, font):
    t = SC[L]; vals = [1985, 10621, 377975, 715000]; x0, w = 216, 432
    X = lambda v: x0 + (math.log10(v) - 3) / 3 * w
    b = [txt(24, 28, t['title'], 14.5 if L == 'en' else 15, INK, 700), txt(24, 48, t['sub'], 10.5, Q)]
    for tk in [1000, 10000, 100000, 1000000]:
        b.append(f'<line x1="{X(tk):.1f}" x2="{X(tk):.1f}" y1="76" y2="240" stroke="{GRID}"/>' + txt(round(X(tk), 1), 258, f'{tk:,}', 10.5, Q, 400, 'middle'))
    b.append(f'<line x1="{x0}" x2="{x0 + w}" y1="240" y2="240" stroke="{KH}" stroke-width="1.2"/>')
    for i, v in enumerate(vals):
        y = 96 + 40 * i; xv = X(v)
        b.append(f'<line x1="{x0}" x2="{xv:.1f}" y1="{y}" y2="{y}" stroke="{GRID}" stroke-width="1.2"/>')
        b.append(f'<circle cx="{xv:.1f}" cy="{y}" r="6" fill="{OR if i == 0 else INK}"/>')
        b.append(txt(round(xv + (-12 if i == 3 else 12), 1), y - 10, f'{v:,} km²', 10.5, Q, 400, 'end' if i == 3 else 'start'))
        b.append(txt(24, y + 4, t['names'][i], 12, INK, 700 if i == 0 else 400))
    b.append(txt(24, 290, t['n1'], 11, INK) + txt(24, 310, t['n2'], 10, Q))
    return svg(322, ''.join(b), font)


NG = {
 'ja': dict(title='確認できた範囲で、流域単位に引かれているのは水の境界だけ', sub='長良川流域（岐阜県郡上市〜三重県桑名市）。公開資料による整理で、現地調査は未実施',
   h=['層', '境界を引いている単位', '確認状況'],
   rows=[('水', '長良川流域（河川法・流域治水）', '流域単位で引かれている', 'basin'), ('食', '世界農業遺産「清流長良川の鮎」の認定地域', '流域とは別の範囲', 'other'),
         ('資金', '岐阜県の森林・環境税と基金（2012年度〜）', '県単位（流域への配分は未調査）', 'other'), ('木材', 'まだ調べていない', '未調査', 'none'), ('生活圏', 'まだ調べていない', '未調査', 'none')],
   note='橙：流域単位。実線：確認済みで別の単位。破線：未調査。木材と生活圏は実証編で調べる（付録B）'),
 'en': dict(title='Of what we could confirm, only the water boundary is drawn by catchment', sub='Nagara River catchment (Gujō, Gifu to Kuwana, Mie). Compiled from public sources; no fieldwork yet',
   h=['Layer', 'Unit that draws the boundary', 'Status'],
   rows=[('Water', 'Nagara catchment (River Act, flood control)', 'drawn by catchment', 'basin'), ('Food', 'GIAHS area, “Ayu of the Nagara River System”', 'a different extent', 'other'),
         ('Money', 'Gifu forest & environment tax and fund (2012–)', 'prefecture-wide', 'other'), ('Timber', 'not yet studied', 'not yet studied', 'none'), ('Living area', 'not yet studied', 'not yet studied', 'none')],
   note='Orange: by catchment. Solid: confirmed, other unit. Dashed: not yet studied (see Appendix B)'),
}


def nagara(L, font):
    t = NG[L]; b = [txt(24, 28, t['title'], 14.5 if L == 'en' else 15, INK, 700), txt(24, 48, t['sub'], 10.5, Q)]
    b.append(txt(24, 78, t['h'][0], 10.5, Q) + txt(120, 78, t['h'][1], 10.5, Q) + txt(470, 78, t['h'][2], 10.5, Q))
    b.append(f'<line x1="24" x2="736" y1="86" y2="86" stroke="{KH}"/>')
    for i, (lay, unit, st, k) in enumerate(t['rows']):
        y = 88 + 48 * i
        b.append(f'<line x1="24" x2="736" y1="{y+44}" y2="{y+44}" stroke="{GRID}"/>')
        stroke = OR if k == 'basin' else (KH if k == 'other' else Q)
        b.append(f'<rect x="470" y="{y+6}" width="266" height="32" rx="16" fill="{OR if k == "basin" else "none"}" fill-opacity="0.12" stroke="{stroke}" stroke-width="{2 if k == "basin" else 1.2}" {"stroke-dasharray=\"4 4\"" if k == "none" else ""}/>')
        b.append(txt(24, y + 27, lay, 12.5, INK, 700))
        b.append(txt(120, y + 27, unit, 12, Q if k == 'none' else INK))
        b.append(txt(603, y + 27, st, 11.5, Q if k == 'none' else INK, 400, 'middle'))
    b.append(txt(24, 352, t['note'], 10.5, Q))
    return svg(364, ''.join(b), font)


WL = {
 'ja': dict(title='仮説H1：山間では流域と生活圏が重なり、平野ではずれる', a='上流（山間）：J(W, L) は大きい', b='下流（平野）：J(W, L) は小さい',
   lw='W 流域（分水界）', ll='L 生活圏', lr='R 資源の流れの範囲', lg='ずれ（L のうち W の外）', gap='ずれ',
   f='J(W, L) = |W∩L| ÷ |W∪L|　1に近いほど一致、0に近いほどずれている', n='模式図であり実測ではない。R は流れの種類（木材・食・資金）ごとに描く'),
 'en': dict(title='Hypothesis H1: catchment and living area coincide in the mountains and diverge on the plains', a='Upstream (valleys): J(W, L) is high', b='Downstream (plains): J(W, L) is low',
   lw='W catchment (divide)', ll='L living area', lr='R resource flows', lg='mismatch (L outside W)', gap='mismatch',
   f='J(W, L) = |W∩L| ÷ |W∪L|: closer to 1 means they coincide, closer to 0 means they diverge', n='Schematic, not measured. R is drawn for each kind of flow (timber, food, money)'),
}


def wl(L, font):
    t = WL[L]; wp = 'M110 150 Q150 96 220 110 Q300 120 296 190 Q292 262 210 276 Q130 284 104 220 Q90 180 110 150Z'
    b = [txt(24, 28, t['title'], 14 if L == 'en' else 15, INK, 700), txt(24, 64, t['a'], 12.5, INK, 700), txt(388, 64, t['b'], 12.5, INK, 700)]
    b.append(f'<defs><mask id="wlm" maskUnits="userSpaceOnUse" x="-400" y="-100" width="1600" height="700"><rect x="-400" y="-100" width="1600" height="700" fill="white"/><path d="{wp}" fill="black"/></mask></defs>')
    W = f'<path d="{wp}" fill="{BL}" fill-opacity="0.08" stroke="{BL}" stroke-width="2"/>'
    b.append(f'<g><ellipse cx="204" cy="194" rx="156" ry="104" fill="none" stroke="{Q}" stroke-width="1.2" stroke-dasharray="2 4"/>{W}<ellipse cx="200" cy="194" rx="82" ry="62" fill="none" stroke="{INK}" stroke-width="1.5" stroke-dasharray="6 4"/></g>')
    b.append(f'<g transform="translate(364 0)"><ellipse cx="214" cy="198" rx="158" ry="106" fill="none" stroke="{Q}" stroke-width="1.2" stroke-dasharray="2 4"/>{W}'
             f'<ellipse cx="292" cy="224" rx="70" ry="48" fill="{OR}" fill-opacity="0.35" mask="url(#wlm)"/><ellipse cx="292" cy="224" rx="70" ry="48" fill="none" stroke="{INK}" stroke-width="1.5" stroke-dasharray="6 4"/></g>')
    b.append(txt(690, 290, t['gap'], 11, INK, 400, 'middle'))
    b.append(f'<line x1="24" x2="52" y1="334" y2="334" stroke="{BL}" stroke-width="2"/>' + txt(60, 338, t['lw'], 10.5))
    b.append(f'<line x1="200" x2="228" y1="334" y2="334" stroke="{INK}" stroke-width="1.5" stroke-dasharray="6 4"/>' + txt(236, 338, t['ll'], 10.5))
    b.append(f'<line x1="320" x2="348" y1="334" y2="334" stroke="{Q}" stroke-width="1.2" stroke-dasharray="2 4"/>' + txt(356, 338, t['lr'], 10.5))
    b.append(f'<rect x="512" y="327" width="28" height="14" rx="3" fill="{OR}" fill-opacity="0.35"/>' + txt(548, 338, t['lg'], 10.5))
    b.append(txt(24, 366, t['f'], 11, INK) + txt(24, 388, t['n'], 10, Q))
    return svg(400, ''.join(b), font)


FIGS = {'venn': venn, 'trajection': trajection, 'heatmap': heatmap, 'scale': scale, 'wl': wl, 'nagara': nagara}
ORDER = ['venn', 'trajection', 'heatmap', 'scale', 'wl', 'nagara']
CAP = {
 'ja': {'venn': '三つの知り方の重なりと境界概念の位置', 'trajection': '風土としての流域を生む通態の往復', 'heatmap': '15の境界概念の距離（付録A）',
        'scale': '境界の大きさの比較（対数軸）', 'wl': '測る流域（W）と生きる流域（L）の重なり（仮説H1の模式図）', 'nagara': '長良川流域の層ごとの確認状況'},
 'en': {'venn': 'How three ways of knowing overlap, and where boundary concepts sit', 'trajection': 'The exchange (trajection) that produces the fūdo-catchment',
        'heatmap': 'Distances between fifteen boundary concepts (Appendix A)', 'scale': 'Comparing the size of boundaries (log scale)',
        'wl': 'Overlap of the measured (W) and lived (L) catchment — schematic for H1', 'nagara': 'What is confirmed, layer by layer, on the Nagara'},
}
