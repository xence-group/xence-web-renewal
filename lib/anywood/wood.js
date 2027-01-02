// 木の見え方。年輪を「材の中を通る立体」として計算するので、どこを切っても木口には年輪、側面には柾目・板目が正しくつながる。
// 画像は使わない。単位は mm。THREE は呼ぶ側から渡す（辞典とウェブサイトで three の版が違うため）。
const NOISE = `
varying vec3 vW; varying vec3 vWn;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.17;}
uniform vec4 uP; uniform vec4 uK; uniform float uS; uniform float uB; uniform vec4 uH; // uP=(芯の位置2つ, 年輪の幅, 種) uK=(向き, 樹種, 芯材の半径, 濃さ)
vec3 toL(vec3 c){return pow(c,vec3(2.2));}
// 返り値 xyz=色 w=つや消しの度合い。hgt は細かな凹凸の高さ
vec4 wood(vec3 q,vec3 nq,out float hgt){
 float ax=uK.x; vec3 p=ax<.5?q:ax<1.5?q.yzx:q.zxy; vec3 n=ax<.5?nq:ax<1.5?nq.yzx:nq.zxy; // p.x が木目の向き
 float u=p.x+uP.w*731., s=uP.w*57.; vec2 c=p.yz-uP.xy;
 c+=vec2(fb(vec3(u*.0016,s,1.))-.5,fb(vec3(u*.0016,s,9.))-.5)*uS;            // 幹のゆるい曲がり。板目の山形をつくる
 float a=atan(c.y,c.x), r=length(c);
 r*=1.+.035*sin(a*2.+s)+.018*sin(a*3.+s*2.3)+.006*sin(a*5.+s);                  // 真円でない年輪
 r+=(fb(vec3(c*.03,u*.0016+s))-.5)*3.2+(vn(vec3(c*.12,u*.003+s))-.5)*.7;
 float w=uP.z, x=r*(1.+r*.0022)/w+(vn(vec3(r/w*.33,s,2.))-.5)*1.3, f=fract(x), id=floor(x), aa=fwidth(x);
 float late=0.; for(int t=0;t<5;t++){float xx=x+(float(t)-2.)*.22*min(aa,2.),ff=fract(xx),kk=h31(vec3(floor(xx),s,4.));late+=smoothstep(mix(.38,.66,kk),.93,ff)*(1.-smoothstep(.95,1.,ff))*mix(.5,1.,h31(vec3(floor(xx),s,8.)))*.2;} // 1画素の幅で平均して、ちらつきを消す
 late=mix(late,.27,smoothstep(.8,2.2,aa));   // 遠いときは平均の濃さへ
 float end=smoothstep(.55,.9,abs(n.x)), fine=1.-smoothstep(.35,1.4,fwidth(p.y)+fwidth(p.z)+fwidth(p.x)*.05);
 float fib=vn(vec3(u*.018,p.y*1.9,p.z*1.9))*.6+vn(vec3(u*.045,p.y*4.7,p.z*4.7))*.4;  // 繊維の筋
 float pore=vn(vec3(p.yz*3.1,u*.5)); float ray=smoothstep(.72,.95,vn(vec3(a*(40.+r*.9),r*.045,s)));
 float heart=1.-smoothstep(uK.z*.8,uK.z*1.2,r+6.*(fb(vec3(a*2.,u*.004,s))-.5));
 vec3 e,l,he,hl; if(uK.y<.5){e=toL(vec3(.925,.80,.625));l=toL(vec3(.70,.47,.285));he=toL(vec3(.855,.655,.485));hl=toL(vec3(.56,.325,.20));} // 杉：辺材は淡く、芯材は赤い
 else{e=toL(vec3(.77,.60,.42));l=toL(vec3(.58,.41,.265));he=e;hl=l;}                                                                  // 樫
 vec3 col=mix(mix(e,he,heart),mix(l,hl,heart),late);
 float big=fb(vec3(u*.0025,c*.013)+s); col*=mix(.86,1.12,big);
 col*=mix(1.,mix(.84,1.13,fib),(1.-end)*mix(.5,1.,fine));
 col*=mix(vec3(1),vec3(.74,.67,.60)*mix(.9,1.08,pore),end); col*=1.+end*ray*.16*fine;
 if(uK.y>.5){float fl=smoothstep(.62,.9,vn(vec3(u*.05,p.y*.9,p.z*2.6)));col*=1.-fl*.16*(1.-end);}
 if(uB>.5){float up=smoothstep(.1,.45,n.y),m=fb(vec3(u*.0125,c*.042)+s)+.16*(vn(vec3(u*.045,c*.3)+s)-.5)+.07*(vn(vec3(u*.16,c*1.1)+s)-.5),m2=fb(vec3(u*.02,c*.5)+s*1.7);col=mix(col,toL(vec3(.87,.71,.48))*mix(.82,1.1,fib),up*.62);float pt=smoothstep(.520,.540,m)*up,rim=smoothstep(.495,.520,m)*(1.-smoothstep(.520,.545,m))*up;col=mix(col,toL(vec3(.72,.49,.27)),rim*.5);col=mix(col,mix(toL(vec3(.33,.175,.095)),toL(vec3(.60,.37,.20)),smoothstep(.3,.72,m2)),pt*.93);up*=1.;}
 hgt=(late*.5-fib*.32*(1.-end)+end*pore*.35)*fine; col*=uK.w;
 return vec4(col,mix(.74,.56,late)+end*.16);
}`;
let n0 = 0; const H = x => { const v = Math.sin(x * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export function woodMat(THREE, { box: [a, b], kind = 'sugi', seed = ++n0, ax, tint, core: core0, pith: pith0, bark, holes, ...rest }) {
  const l = b.map((v, i) => v - a[i]); ax = ax ?? l.indexOf(Math.max(...l)); const i = (ax + 1) % 3, j = (ax + 2) % 3, oak = kind === 'oak', S = Math.max(l[i], l[j]);
  // 木取り。日本の木造の使い方に合わせる。
  //  角材（短い辺が75mm以上の柱・土台・桁・梁）＝芯持ち材：芯は断面のほぼ中央
  //  薄い材（貫・板・雇い材）＝芯去り材：芯は広い面の外。寝かせて使う板は木表（芯の反対側）を上にする
  //  栓・楔＝目の通った割り木。芯は遠く、年輪はほぼまっすぐ
  const R1 = H(seed * 3.1 + 1) - .5, R2 = H(seed * 1.7 + 5) - .5, mn = Math.min(l[i], l[j]), c0 = k => (a[k] + b[k]) / 2, core = core0 ?? (!oak && mn >= 75), pith = {};
  if (core) { pith[i] = c0(i) + R1 * l[i] * .1; pith[j] = c0(j) + R2 * l[j] * .1; }
  else if (oak) { pith[i] = c0(i) + 70 + 40 * R1; pith[j] = c0(j) + 30 * R2; }
  else { const th = l[i] <= l[j] ? i : j, wd = th === i ? j : i, sg = th === 2 ? -1 : R1 < 0 ? -1 : 1; pith[th] = c0(th) + sg * (l[th] / 2 + Math.min(110, l[wd] * .32) + 10); pith[wd] = c0(wd) + R2 * l[wd] * .25; }
  if (pith0) { pith[i] = pith0[0]; pith[j] = pith0[1]; }
  const m = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, envMapIntensity: 1, ...rest });
  const U = { uP: { value: new THREE.Vector4(pith[i], pith[j], oak ? 2.2 : 4.6 + 1.4 * H(seed * 9.3), H(seed * 5.9)) }, uK: { value: new THREE.Vector4(ax, oak ? 1 : 0, core ? Math.max(l[i], l[j]) * .33 + mn * .06 * H(seed * 2.2) : Math.min(95, mn / 2 + S * .42), .93 + .13 * H(seed * 7.7)) }, uS: { value: core ? 9 : oak ? 3 : pith0 ? 7 : 20 }, uB: { value: bark ? 1 : 0 }, uH: { value: new THREE.Vector4(...(holes || [9e5, 9e5, 9e5, 9e5])) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vW; varying vec3 vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(min(distance(vW.xz,uH.xy),distance(vW.xz,uH.zw))<6.4)discard; float wH; vec4 wC=wood(vW,normalize(vWn),wH); diffuseColor.rgb*=wC.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=wC.w;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),R1=cross(dy,normal),R2=cross(normal,dx);float dt=dot(dx,R1);vec3 gr=sign(dt)*(dFdx(wH)*R1+dFdy(wH)*R2)*.16;normal=normalize(abs(dt)*normal-gr);}');
  };
  m.customProgramCacheKey = () => 'wood7'; if (tint) m.color.set(tint); return m;
}
// 撮影台の光：大きな窓1つ、上からの面光源、暗い床。環境として映し込む
export function studio(THREE, rd) {
  const s = new THREE.Scene(), add = (c, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  const d = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y*.5+.5;gl_FragColor=vec4(mix(vec3(.30,.275,.25),vec3(.74,.78,.82),smoothstep(.2,.95,y)),1.);}' })); s.add(d);
  add('#fff6ea', 5, 16, 14, [-16, 12, 10]); add('#ffffff', 2.4, 20, 20, [0, 24, 0]); add('#dfe9f5', 1.1, 10, 16, [22, 6, 6]);
  const p = new THREE.PMREMGenerator(rd), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
