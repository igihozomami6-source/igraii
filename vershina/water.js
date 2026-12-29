// Вода всех трасс: волны, течение, глубина, блики на дне, пена, следы машины, дождь
// и отражение берегов, деревьев и мостов по прошлому кадру (его готовит post.js).
import * as THREE from './lib/three.module.js';
import { Q as QL } from './lite.js?v=64';
export const WET = { rf: { value: null }, pv: { value: new THREE.Matrix4() }, on: { value: 0 }, seen: false };
// Текстура волн, бесшовная: наклон x и z, высота, кружево (блики на дне и пена)
let WT = null; function waves() { if (WT) return WT; const S = 512, H = new Float32Array(S * S), TAU = Math.PI * 2; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, cx = new Float32Array(S), sx = new Float32Array(S), cz = new Float32Array(S), sz = new Float32Array(S);
  for (let w = 0; w < 54; w++) { const k = 3 * Math.pow(15, w / 53), a = (rnd() + rnd() - 1) * 1.5, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k), l = Math.hypot(kx, kz); if (!l) continue; const A = Math.pow(l, -1.25), p = rnd() * TAU; for (let i = 0; i < S; i++) { const u = i / S * TAU; cx[i] = Math.cos(kx * u + p); sx[i] = Math.sin(kx * u + p); cz[i] = Math.cos(kz * u); sz[i] = Math.sin(kz * u); } for (let j = 0, q = 0; j < S; j++) { const c = cz[j] * A, s = sz[j] * A; for (let i = 0; i < S; i++, q++) H[q] += cx[i] * c - sx[i] * s; } }
  let m = 0; for (let i = 0; i < H.length; i++) m += H[i] * H[i]; m = Math.sqrt(m / H.length); for (let i = 0; i < H.length; i++) H[i] = Math.exp(H[i] / m * .42); // гребни острее впадин
  const G = 11, px = [], pz = []; for (let i = 0; i < G * G; i++) { px.push(rnd()); pz.push(rnd()); } const D = new Uint8Array(S * S * 4), u8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = j * S + i, l = j * S + (i + S - 1) % S, r = j * S + (i + 1) % S, u = ((j + S - 1) % S) * S + i, d = ((j + 1) % S) * S + i, x = i / S * G, z = j / S * G, X = x | 0, Z = z | 0; let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) { const c = ((Z + v + G) % G) * G + (X + w + G) % G, e = X + w + px[c] - x, f = Z + v + pz[c] - z, t = e * e + f * f; if (t < a) { b = a; a = t; } else if (t < b) b = t; }
    D[q * 4] = u8(.5 + (H[l] - H[r]) * 3.2); D[q * 4 + 1] = u8(.5 + (H[u] - H[d]) * 3.2); D[q * 4 + 2] = u8(H[q] * .36); D[q * 4 + 3] = u8(1 - (Math.sqrt(b) - Math.sqrt(a)) * 2.1); }
  WT = new THREE.DataTexture(D, S, S); WT.wrapS = WT.wrapT = THREE.RepeatWrapping; WT.minFilter = THREE.LinearMipmapLinearFilter; WT.magFilter = THREE.LinearFilter; WT.generateMipmaps = true; WT.anisotropy = QL.lite ? 1 : 8; WT.needsUpdate = true; return WT; }

// с мель, m глубже, d глубина, k мутность, w высота волны, fl течение, r бурность, fo пена у берега, ca блики на дне
const LOOK = {
  sea: { s: [.13, .42, .38], m: [.018, .20, .24], d: [.006, .062, .105], k: .75, w: .62, fl: [.32, .06], r: 0, fo: 1, ca: 1 },
  dvina: { s: [.21, .15, .075], m: [.075, .075, .055], d: [.03, .055, .07], k: 1.5, w: .42, fl: [.10, .26], r: 0, fo: .35, ca: .5 },
  pond: { s: [.17, .115, .055], m: [.062, .066, .034], d: [.022, .036, .026], k: 2, w: .2, fl: [.05, .05], r: 0, fo: .12, ca: .45 },
  forest: { s: [.09, .075, .035], m: [.03, .034, .02], d: [.012, .02, .016], k: 1.9, w: .26, fl: [0, .5], r: .25, fo: .35, ca: .5 },
  ice: { s: [.19, .235, .225], m: [.10, .155, .155], d: [.055, .11, .12], k: 3.6, w: .5, fl: [.95, 0], r: .8, fo: .8, ca: .25 },
  milk: { s: [.18, .29, .28], m: [.085, .205, .21], d: [.045, .14, .16], k: 3.2, w: .55, fl: [1.1, 0], r: 1, fo: 1, ca: .25 },
  clay: { s: [.27, .165, .105], m: [.19, .11, .07], d: [.12, .07, .048], k: 2.8, w: .5, fl: [1, 0], r: .8, fo: .7, ca: .1 },
  clear: { s: [.10, .115, .07], m: [.035, .075, .062], d: [.012, .04, .042], k: 1.25, w: .4, fl: [.7, 0], r: .55, fo: .6, ca: .55 },
  tarn: { s: [.11, .13, .10], m: [.02, .062, .075], d: [.007, .03, .045], k: 1.9, w: .17, fl: [.05, .03], r: 0, fo: .1, ca: .8 },
  glacier: { s: [.16, .36, .35], m: [.045, .27, .29], d: [.015, .16, .20], k: 1.5, w: .17, fl: [.05, .03], r: 0, fo: .1, ca: .4 },
  brook: { s: [.10, .085, .05], m: [.04, .045, .032], d: [.02, .03, .024], k: 2.2, w: .4, fl: [0, .7], r: .7, fo: .6, ca: .6 },
  hole: { s: [.03, .12, .15], m: [.012, .06, .085], d: [.005, .03, .05], k: 1, w: .16, fl: [.04, .05], r: 0, fo: 0, ca: 0 },
};
const f = (v, n = 4) => Number(v).toFixed(n), v3 = a => `vec3(${a.map(x => f(x)).join()})`;
export function createWater({ T, hT, U, low, HALF, CELL, N, MAP, glsl = '' }) {
  const NW = low ? 6 : 10, wk = Array.from({ length: NW }, () => new THREE.Vector4(0, 0, 99, 0)), uW = { value: wk }, uV = { value: new THREE.Vector3(0, 1, 0) }, tW = { value: waves() }, steps = low ? 14 : 26, all = [];
  const mat = (kind, o = {}) => { const L = LOOK[kind], SEA = kind === 'sea', HOLE = kind === 'hole', BIG = SEA || kind === 'dvina', m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .06, transparent: true, depthWrite: false, envMapIntensity: 1.2, side: HOLE ? THREE.DoubleSide : THREE.FrontSide }); m.name = 'water'; if (HOLE) m.depthWrite = true;
    // низкое качество: глубина, одна волна и цвет неба вместо отражений
    if (QL.lite) { m.onBeforeCompile = s => { Object.assign(s.uniforms, { tH: { value: hT }, tW, uT: U.uT }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform highp sampler2D tH;uniform sampler2D tW;uniform float uT;vec2 gN;float gA;float hW(vec2 w){vec2 u=(w+${f(HALF, 3)})/${f(CELL, 5)};ivec2 i=clamp(ivec2(floor(u)),ivec2(0),ivec2(${N - 2}));vec2 a=clamp(u-vec2(i),0.,1.);return mix(mix(texelFetch(tH,i,0).r,texelFetch(tH,i+ivec2(1,0),0).r,a.x),mix(texelFetch(tH,i+ivec2(0,1),0).r,texelFetch(tH,i+ivec2(1,1),0).r,a.x),a.y);}`)
        .replace('#include <map_fragment>', `float dp=${HOLE ? '2.5' : 'vW.y-hW(vW.xz)'};if(dp<-.02)discard;vec4 wv4=texture2D(tW,vW.xz*.07-vec2(${f(L.fl[0])},${f(L.fl[1])})*uT*.07);gN=(wv4.xy-.5)*${f(L.w)};float foam=smoothstep(.2,.0,dp)*smoothstep(.35,.8,wv4.a)*${f(L.fo)};gA=max(1.-exp(-dp*${f(L.k)}),foam*.8);diffuseColor.rgb=mix(mix(mix(${v3(L.s)},${v3(L.m)},smoothstep(.1,1.5,dp)),${v3(L.d)},smoothstep(1.2,5.,dp)),vec3(.8,.84,.85),foam*.9);`)
        .replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(vec3(gN.x,1.,gN.y)),0.)).xyz);')
        .replace('#include <opaque_fragment>', `{vec3 V=normalize(cameraPosition-vW);float F=.03+.6*pow(1.-clamp(dot(normalize(vec3(gN.x,1.,gN.y)),V),0.,1.),4.);vec3 sk=vec3(.5);\n#ifdef USE_FOG\nsk=fogColor;\n#endif\nfloat A=clamp(1.-(1.-gA*.97)*(1.-F),.02,1.);outgoingLight=(totalDiffuse*gA*(1.-F)+sk*F)/A;diffuseColor.a=A;}\n#include <opaque_fragment>`); };
      m.customProgramCacheKey = () => 'waterL' + kind + MAP.id; return m; }
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { tH: { value: hT }, tW, tRf: WET.rf, uPV: WET.pv, uOn: WET.on, uT: U.uT, uCar: U.uCar, uRain: MAP.kili && !MAP.ring ? { value: 0 } : U.uRain, uWk: uW, uVel: uV });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW;uniform highp sampler2D tH;uniform sampler2D tW;uniform highp sampler2D tRf;uniform mat4 uPV;uniform float uT,uRain,uOn;uniform vec3 uCar,uVel;uniform vec4 uWk[${NW}];float gF,gA,gD,gC,gS;vec2 gN;
        float wh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float wv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
        float hW(vec2 w){vec2 u=(w+${f(HALF, 3)})/${f(CELL, 5)};ivec2 i=clamp(ivec2(floor(u)),ivec2(0),ivec2(${N - 2}));vec2 a=clamp(u-vec2(i),0.,1.);return mix(mix(texelFetch(tH,i,0).r,texelFetch(tH,i+ivec2(1,0),0).r,a.x),mix(texelFetch(tH,i+ivec2(0,1),0).r,texelFetch(tH,i+ivec2(1,1),0).r,a.x),a.y);}
        // отражение: луч идёт по экрану прошлого кадра, пока не уйдёт за предмет
        vec4 ssr(vec3 P,vec3 R,float j){vec4 a=uPV*vec4(P,1.),b=uPV*vec4(P+R*1500.,1.);if(uOn<.5||a.w<.2)return vec4(0);if(b.w<.2)b=mix(a,b,(a.w-.2)/(a.w-b.w));vec2 p=a.xy/a.w,q=b.xy/b.w,d=q-p;float k0=1./a.w,k1=1./b.w;vec2 l=(sign(d)-p)/(d+vec2(equal(d,vec2(0)))*1e-6);float e=min(1.,l.y);if(e<=0.)return vec4(0);d*=e;k1=mix(k0,k1,e);
          ivec2 sz=textureSize(tRf,0);float s0=0.,w0=a.w,hit=0.,s=0.;for(int i=0;i<${steps};i++){float t=(float(i)+j)/${steps}.;s=t*(.35+.65*t);vec2 u=(p+d*s)*.5+.5;float w=1./mix(k0,k1,s),z=texelFetch(tRf,clamp(ivec2(u*vec2(sz)),ivec2(0),sz-1),0).a;if(w>z&&w0<z*1.08+.6){hit=1.;break;}s0=s;w0=w;}
          if(hit<.5)return vec4(0);for(int i=0;i<${low ? 4 : 5};i++){float h=(s0+s)*.5;vec2 u=(p+d*h)*.5+.5;float w=1./mix(k0,k1,h),z=texelFetch(tRf,clamp(ivec2(u*vec2(sz)),ivec2(0),sz-1),0).a;if(w>z)s=h;else s0=h;}
          {vec2 u=(p+d*s)*.5+.5;float w=1./mix(k0,k1,s),z=texelFetch(tRf,clamp(ivec2(u*vec2(sz)),ivec2(0),sz-1),0).a;if(w>z*1.15+1.)return vec4(0);}vec2 u=(p+d*s)*.5+.5;return vec4(texture2D(tRf,clamp(u,.002,.998)).rgb,smoothstep(-.35,-.05,min(u.x,1.-u.x))*smoothstep(0.,.10,1.-u.y)*smoothstep(-.01,.02,u.y));}`)
        .replace('#include <map_fragment>', `float dp=${HOLE ? '2.5' : 'vW.y-hW(vW.xz)'};if(dp<-.02)discard;vec3 eV=cameraPosition-vW;float dist=length(eV);vec2 xz=vW.xz${BIG ? '' : ''};
          float spd=${L.r ? 'smoothstep(-.05,.55,dp)*.75+.25' : '1.'},fa=fract(uT*.21),fb=fract(uT*.21+.5),mx=abs(fa*2.-1.);vec2 fl=${o.fl || `vec2(${f(L.fl[0])},${f(L.fl[1])})`}*spd/.21;
          ${L.r ? `#define FL(S,K) mix(texture2D(tW,(xz-fl*fa)*S+K),texture2D(tW,(xz-fl*fb)*S+K+.37),mx)` : `#define FL(S,K) texture2D(tW,(xz-fl*.21*uT)*S+K)`}
          vec4 a1=FL(.085,0.),a2=FL(.27,.21);vec4 a3=texture2D(tW,mat2(.8,-.6,.6,.8)*xz*.031+uT*vec2(.007,.004));
          vec2 n=(a1.xy-.5)*.55+(a2.xy-.5)*.42*smoothstep(90.,12.,dist)+(a3.xy-.5)*.6;float hh=a1.z*.5+a3.z*.5;
          ${BIG ? `vec4 a4=texture2D(tW,mat2(.96,.28,-.28,.96)*xz*.0071+uT*vec2(.0021,.0009));n=mix(n,(a3.xy-.5)*.55+(a4.xy-.5)*.75,smoothstep(25.,160.,dist));n*=mix(1.,.62,smoothstep(60.,700.,dist));n*=.62+.76*smoothstep(.3,.75,texture2D(tW,xz*.0023+uT*.0005).z);` : ''}
          n*=${f(L.w)}*(.35+.65*smoothstep(0.,.5,dp));float foam=0.,spk=wv(xz*1.7+uT*.2),lace=${BIG ? 'a2.a*.6+texture2D(tW,xz*.11+n*.4+uT*.006).a*.4' : 'clamp((wv(xz*3.1+n*5.-uT*.6)*.4+wv(xz*8.3+n*7.+uT*.5)*.35+wv(xz*19.-uT*.7)*.25)*1.7-.35+a2.a*.18,0.,1.)'};
          ${L.r ? `{vec2 fd=normalize(fl+1e-5),q=vec2(dot(xz,fd),dot(xz,vec2(-fd.y,fd.x)));float st=wv(vec2(q.x*.16-uT*.55,q.y*1.1))*.6+wv(vec2(q.x*.5-uT*1.3,q.y*3.1))*.4,rf=smoothstep(.75,.12,dp)*smoothstep(.0,.1,dp);foam+=smoothstep(.60,.84,st*.70+rf*.22+hh*.12)*${f(L.r * .75)}*(.35+.65*lace);n+=fd*sin(q.x*3.4+uT*.8+wv(q*.6)*6.)*rf*${f(L.r * .10)};}` : ''}
          ${SEA ? `{float ph=dp*4.6+uT*.55+wv(xz*vec2(.05,.028))*4.,w=fract(ph),am=smoothstep(1.7,.25,dp)*smoothstep(-.02,.2,dp);foam=max(foam,(smoothstep(.55,.97,w)*smoothstep(1.,.965,w)*(.35+.9*lace)+smoothstep(.5,.0,w)*smoothstep(.45,.75,lace)*.55)*am);n.x+=(smoothstep(.6,.95,w)-smoothstep(.95,1.,w)*1.6)*am*.34;float sw=dp+.06*sin(uT*.9+xz.y*.13)+.03*lace;foam=max(foam,smoothstep(.17,.03,sw)*(.3+.8*lace));foam=max(foam,smoothstep(.80,.98,a1.z*.7+a3.z*.45)*lace*.55*smoothstep(1.2,3.,dp)*smoothstep(260.,60.,dist));}` : HOLE ? '' : `foam+=smoothstep(.16,.0,dp-.05*a2.z)*smoothstep(.38,.8,lace+spk*.25)*${f(L.fo)};`}
          // машина: бурун, расходящиеся круги и след
          float cd=length(xz-uCar.xz);if(cd<34.&&abs(uCar.y-vW.y-.4)<1.5){float sp=uVel.z;vec2 r=(xz-uCar.xz)/max(cd,.01);float fr=dot(r,uVel.xy);n+=r*sin(cd*5.-uT*7.)*smoothstep(6.5,1.6,cd)*(.05+.10*min(1.,sp*.3));foam+=smoothstep(3.3,1.5,cd+(1.-fr)*.3)*smoothstep(.35,.8,lace+spk*.35)*min(1.,.15+sp*.28)*.9;
            for(int i=0;i<${NW};i++){vec4 k=uWk[i];if(k.w<.01)continue;vec2 e=xz-k.xy;float l=length(e),R=1.1+k.z*1.15,b=exp(-pow((l-R)*1.7,2.));float q=k.w*exp(-k.z*.75);n+=e/max(l,.01)*cos((l-R)*3.2)*b*q*.32;foam+=(b*.45+smoothstep(1.7+k.z*.35,.2,l)*.75*exp(-k.z*.5))*smoothstep(.42,.85,lace+.18-k.z*.05+spk*.25)*q;}}
          if(uRain>.03&&dist<45.){for(int i=0;i<2;i++){vec2 p=xz*(1.7+float(i)*.9)+float(i)*7.3,c=floor(p);float h0=wh(c),t=fract(uT*(.9+h0*.5)+h0*7.),l;vec2 e=fract(p)-.5-(vec2(h0,wh(c+3.1))-.5)*.5;l=length(e);n+=e/max(l,.01)*sin((l-t*.45)*46.)*smoothstep(.09,.0,abs(l-t*.45))*(1.-t)*.42*uRain*smoothstep(45.,18.,dist);}}
          foam=clamp(foam,0.,1.);float dq=${HOLE ? 'dp' : 'max(0.,mix(dp,vW.y-hW(xz+n*min(dp,1.5)*1.4),.7))'};
          float ab=1.-exp(-dq*${f(L.k)});diffuseColor.rgb=mix(mix(${v3(L.s)},${v3(L.m)},smoothstep(.1,${BIG ? '2.' : '1.'},dq)),${v3(L.d)},smoothstep(${BIG ? '1.6,7.' : '.8,2.6'},dq));${glsl && !o.fl ? glsl.replace(/foam\*=/, 'foam*=1.6*') : ''}
          ${SEA ? 'diffuseColor.rgb+=vec3(.01,.10,.09)*smoothstep(.42,.75,hh)*smoothstep(120.,10.,dist);' : ''}
          float cs=${L.ca ? `pow(min(texture2D(tW,xz*.19+n*.25+uT*vec2(.021,.013)).a,texture2D(tW,xz.yx*.153-n*.2-uT*vec2(.017,.012)).a),2.6)*2.4*smoothstep(.02,.22,dp)*exp(-dp*1.7)*smoothstep(38.,8.,dist)*${f(L.ca)}` : '0.'};
          gN=n;gF=foam;gA=ab;gD=dp;gC=cs;gS=smoothstep(30.,500.,dist);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.85),foam*.92);`)
        .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.07,.24,gS),.75,gF);')
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(vec3(gN.x,1.,gN.y)),0.)).xyz);')
        .replace('#include <opaque_fragment>', `{vec3 V=normalize(cameraPosition-vW),Nw=normalize(vec3(gN.x,1.,gN.y));float nv=clamp(dot(Nw,V),.02,1.),F=.022+.978*pow(1.-nv,5.);F*=mix(1.,.72,gS)*(1.-gF);
          float ds=length(cameraPosition-vW),nk=mix(.42,.15,smoothstep(6.,90.,ds));vec3 Nr=normalize(vec3(gN.x*nk,1.,gN.y*nk)),R=reflect(-V,Nr);R.y=max(R.y,.02);R=normalize(R);Nr=normalize(R+V);vec3 ev=vec3(0);
          #ifdef USE_ENVMAP
          ev=getIBLRadiance(geometryViewDir,normalize((viewMatrix*vec4(Nr,0.)).xyz),.06);
          #endif
          float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec4 sr=F>.03?ssr(vW+vec3(0,.03,0),R,.78+.22*jt):vec4(0);vec3 rf=mix(ev,sr.rgb,sr.a);
          float ba=max(gA*.97,gF*.86),A=1.-(1.-ba)*(1.-F);vec3 sun=vec3(0);
          #if NUM_DIR_LIGHTS > 0
          sun=directionalLights[0].color;
          #endif
          vec3 pm=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*ba*(1.-F)+rf*F+min(reflectedLight.directSpecular,vec3(9.))+sun*vec3(.055,.052,.036)*gC*(1.-gF);A=clamp(A*smoothstep(-.02,.05,gD),.015,1.);pm*=smoothstep(-.02,.05,gD);outgoingLight=pm/A;diffuseColor.a=A;}
          #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'water' + kind + (o.fl || '') + MAP.id + low; return m; };
  const mark = w => { w.renderOrder = 1; w.receiveShadow = false; w.castShadow = false; w.onAfterRender = () => { WET.seen = true; }; all.push(w); return w; };
  const main = MAP.dvina || MAP.city ? 'dvina' : MAP.ring ? 'sea' : MAP.aco ? 'clay' : MAP.kos ? 'clear' : MAP.eve ? 'milk' : MAP.elb ? 'ice' : MAP.kili ? 'pond' : 'forest';
  // озёра, лесные ручьи и полынья нарисованы в файлах своих трасс, здесь им меняется только материал
  const adopt = (scene, lakeN) => { const L = [], M = {}; scene.traverse(w => { if (w.isMesh && !Array.isArray(w.material)) { const a = w.material, k = lakeN && a.normalMap === lakeN ? MAP.elb && !MAP.aco && !MAP.kos && !MAP.den ? 'glacier' : 'tarn' : a.name === 'brook' ? 'brook' : a.name === 'sea' ? 'hole' : 0; if (k) L.push([w, k]); } }); for (const [w, k] of L) { w.material = M[k] ??= mat(k); mark(w); } };
  // след: где машина ехала по воде
  let lx = 0, lz = 0, lt = 0, li = 0, sp = 0; const tick = (x, y, z, wet) => { const t = U.uT.value, d = t - lt; if (d <= 0 || d > .5) { lt = t; lx = x; lz = z; return; } lt = t; const vx = (x - lx) / d, vz = (z - lz) / d, v = Math.hypot(vx, vz); if (v < 60) { sp += (v - sp) * Math.min(1, d * 6); if (v > .3) uV.value.set(vx / v, vz / v, sp); else uV.value.z = sp; } lx = x; lz = z; for (const k of wk) k.z += d; const p = wk[li]; if (wet && sp > .4 && Math.hypot(p.x - x, p.y - z) > .7 + sp * .12) { li = (li + 1) % NW; wk[li].set(x, z, 0, Math.min(1, .25 + sp * .16)); } };
  return { mat, mark, adopt, tick, main, all };
}
