{
const PAL=__PAL__,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement,esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=t=>t*t*(3-2*t),sakin=matchMedia('(prefers-reduced-motion:reduce)').matches;
const st={pal:'rei',mode:null,odak:['React','MongoDB'],ekran:'masa'};try{Object.assign(st,JSON.parse(localStorage.getItem('temrin-site')||'{}'))}catch{}
if(!PAL[st.pal])st.pal='rei';
const AY=['OCA','ŞUB','MAR','NİS','MAY','HAZ','TEM','AĞU','EYL','EKİ','KAS','ARA'],bu=new Date();
const seal=(s,r=-10)=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true" style="transform:rotate(${r}deg);display:block"><g fill="none" stroke="var(--m,var(--seal))"><circle cx="50" cy="50" r="46" stroke-width="5"/><circle cx="50" cy="50" r="38" stroke-width="1.8"/><path d="M33 31l8 8 17-18" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><rect x="4" y="46" width="92" height="21" rx="3" fill="var(--m,var(--seal))"/><g text-anchor="middle" font-family="sans-serif" font-weight="800"><text x="50" y="61" font-size="13.500" fill="#fff">ÖĞRENDİM</text><text x="50" y="82" font-size="11" fill="var(--m,var(--seal))">${bu.getDate()} ${AY[bu.getMonth()]}</text></g></svg>`;
const EK={masa:['Masa','Soru solda, kod yanında, yolun sağda'],yol:['Yollar','Adımların haritası açıldı'],kitap:['Kütüphane','Konu, zorluk ve etikete göre süz'],not:['Notlar','Yazdıkların bir arada'],gecmis:['Geçmiş','Her gün bir kare']};
const d=()=>PAL[st.pal][root.dataset.mode];
/* Her bölümde pencerenin yazdığı kod: [dosya, kod, sonuç, mühür] */
const KOD={
soru:()=>['soru.jsx',`function handleClick() {\n  setCount(count + 1)\n  setCount(count + 1)\n  setCount(c => c + 1)\n  console.log(count)\n}\n\n// Konsola ne yazılır?\n// Ekranda ne görünür?`,'Log 0, ekran 2. Nedenini yazabildin mi?',1],
not:()=>['cevap.md',`# Benim cevabım\n\nState bir fotoğraf.\nsetCount onu değiştirmez,\nyeni bir render ister.\n\n- log: eski değer, 0\n- ekran: kuyruk bitince 2`,'Not kaydedildi'],
ipucu:()=>['ipucu.js',`ipucu.sonraki()\n// 1: count bu render içinde sabit\n\nipucu.sonraki()\n// 2: setCount kuyruğa iş ekler\n\nipucu.sonraki()\n// 3: kuyruğu sırayla yürüt`,'1 ipucu kaldı'],
cevap:()=>['cevap.js',`for (let s = 5; s > 0; s--) {\n  await bekle(1)\n}\n\nif (await eminMisin()) {\n  cevap.goster()\n}`,'Kilit açıldı'],
masa:()=>['masa.js',`masa.kapat()\nmasa.ac('${EK[st.ekran][0]}')`,EK[st.ekran][1]],
yol:()=>['yol.ts',`const yol = yolKur({\n  hedef: 'Full stack',\n  agirlik: [${st.odak.map(o=>`'${o}'`).join(', ')}],\n  herZaman: [\n    'Algoritma',\n    'Yapay zekâ',\n  ],\n  sira: 'önem',\n  gunSiniri: false,\n})`,`${st.odak.length||'Hiç'} teknoloji öne alındı`],
puan:()=>['puan.ts',`const puan = {\n  kolay: 2,\n  orta: 3,\n  zor: 5,\n}\n\nconst bugun = muhurler\n  .map((m) => puan[m.zorluk])\n  .reduce((a, b) => a + b, 0)`,'Bugün 10 puan, kare koyulaştı'],
tema:()=>['tema.css',`[data-palette='${st.pal}'] {\n  --primary: ${d().primary};\n  --positive: ${d().positive};\n  --negative: ${d().negative};\n  --canvas: ${d().canvas};\n}`,`${PAL[st.pal].ad} giydirildi`],
kit:()=>['Soru.vue',`<script setup lang="ts">\nimport {\n  BaseButton,\n  BaseCard,\n  ActivityGrid,\n} from 'rei-kit'\n</`+`script>\n\n<template>\n  <BaseCard>\n    <BaseButton>Öğrendim</BaseButton>\n  </BaseCard>\n</template>`,'Aynı kit, üç uygulama'],
bedava:()=>['fiyat.ts',`const fiyat = 0\nconst uyelik = false\nconst reklam = false\n\nexport default { fiyat, uyelik, reklam }`,'Her şey dahil'],
son:()=>['bugun.js',`const soru = await bugun.soru()\n\nsoru.yaz()\nsoru.ogrendim()`,'Mühürlendi',1]};
const renk=k=>{const re=/(\/\/[^\n]*|^#[^\n]*)|('[^'\n]*'?)|(<\/?[A-Za-z][\w-]*|\/?>)|\b(const|let|function|return|await|import|export|default|from|for|if|new)\b|(#[0-9a-f]{3,6}\b|\b\d+\b)/gm;let o='',p=0,m;while(m=re.exec(k)){o+=esc(k.slice(p,m.index))+`<span class="k${m[1]?0:m[2]?2:m[3]?3:m[4]?1:4}">${esc(m[0])}</span>`;p=m.index+m[0].length}return o+esc(k.slice(p))};
/* Renk */
const hlAta=()=>$$('[data-hl]').forEach(e=>e.style.setProperty('--hl',`var(--${e.dataset.hl})`));
function yolla(){$$('iframe').forEach(f=>f.src&&f.contentWindow?.postMessage({temrin:1,pal:st.pal,mode:root.dataset.mode,git:f.closest('.mac')?st.ekran:undefined},'*'))}
const palet=()=>Object.entries(PAL).map(([k,p])=>`<button class="pal" data-p="${k}" aria-pressed="${k===st.pal}"><span><i style="background:${p.light.positive}"></i><i style="background:${p.light.negative}"></i><i style="background:${p.light.primary}"></i></span>${p.ad}</button>`).join('');
function boya(){const m=st.mode||root.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');root.dataset.mode=m;root.style.colorScheme=m;for(const[k,v]of Object.entries(PAL[st.pal][m]))root.style.setProperty('--'+(k==='inkSoft'?'soft':k),v);$('#menu').innerHTML=$('#pals').innerHTML=palet();try{localStorage.setItem('temrin-site',JSON.stringify(st))}catch{}yolla();son='';kare()}
/* Ağırlıklar */
const TEK=['React','Next.js','Vue','MongoDB','PostgreSQL','Spring'];
function odak(){$('#odak').innerHTML=TEK.map(t=>`<button data-o="${t}" aria-pressed="${st.odak.includes(t)}">${t}</button>`).join('');const e=$('.pay');if(!e.children.length)e.innerHTML=[...TEK,'Algoritma','Yapay zekâ'].map(t=>`<div>${t}</div>`).join('');[...e.children].forEach(i=>{const w=st.odak.includes(i.textContent);i.className=w?'w':'';i.style.setProperty('--p',w?'100%':/Algo|Yapay/.test(i.textContent)?'58%':'24%')})}
$('.tabs').innerHTML=Object.entries(EK).map(([k,v])=>`<button role="tab" data-e="${k}">${v[0]}</button>`).join('');
const sekme=()=>{$$('.tabs button').forEach((b,i)=>{const on=b.dataset.e===st.ekran;b.setAttribute('aria-selected',on);if(on)$('.tabs').style.setProperty('--at',i)})};
{let x=5;$('.heat').innerHTML=Array.from({length:154},(_,i)=>{x=(x*1103515245+12345)&0x7fffffff;const v=(x>>13)%10,l=v<3?.1:v<5?.25:v<7?.45:v<9?.7:1;return `<i style="background:rgb(255 255 255/${i<30?Math.min(l,.25):l})"></i>`}).join('')}
/* Pencere: duraklar arasında küçülüp kenardan süzülür, durağa varınca açılır ve yazar */
const K=$('#kod'),pre=$('pre',K),alt=$('footer',K),sl=$('.sl',K),top0=$('#top'),uc=$('#uc');sl.innerHTML=`<div style="--m:#ef6b5f">${seal(92)}</div>`;
let D=[],ray=[],W=0,son='',bolum=[],parts=[],his=[];
function olc(){W=innerWidth;const y0=top0.getBoundingClientRect().top+scrollY,box=e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top+scrollY-y0,w:r.width,h:r.height}};
 D=$$('.dk').map(e=>({e,k:e.dataset.k,...box(e)}));bolum=$$('#top>section').map(e=>({e,...box(e),yan:+e.dataset.yan}));parts=$$('.part').map(e=>({e,...box(e)}));his=$$('.hl').map(e=>({e,y:box(e).y}));
 const sol=W>1240?(W-1200)/2:W>780?14:9,sag=W-sol,X=[sol,sag,W/2],H=top0.scrollHeight,mob=W<=780;ray=[[X[mob?0:bolum[0].yan],0]];for(const b of bolum.slice(1)){const x=mob?X[0]:b.yan===2?X[2]:X[b.yan],o=ray.at(-1)[0];if(x!==o)ray.push([o,b.y-(b.e.className==='night'?60:20)],[x,b.y+90])}const sonD=D.at(-1);if(!mob){ray=ray.filter(p=>p[1]<bolum.at(-1).y+100);ray.push([X[2],bolum.at(-1).y+125])}else ray.push([X[0],sonD.y+sonD.h]);
 const p='M'+ray.map(a=>a.map(Math.round).join(' ')).join('L');$('#ray').setAttribute('height',H);for(const r of['#r1','#r2'])$(r).setAttribute('d',p);
 let L=0;ray.forEach((a,i)=>{if(i)L+=Math.hypot(a[0]-ray[i-1][0],a[1]-ray[i-1][1]);a[2]=L});$('#r2').style.strokeDasharray=L;ray.L=L;
 $$('iframe').forEach(f=>{const r=f.parentElement,tel=r.className==='mac'&&W<=780;if(tel){f.width=412;f.height=780}else if(r.className==='mac'){f.width=1440;f.height=900}f.style.transform=`scale(${r.clientWidth/f.width})`});kare()}
function kare(){if(!D.length)return;const vh=innerHeight,y0=top0.offsetTop,s=scrollY-y0,f=s+vh*.52;
 /* imleç */
 const fy=clamp(f,ray[0][1],ray.at(-1)[1]);let i=1;while(i<ray.length-1&&ray[i][1]<fy)i++;const a=ray[i-1],b=ray[i],t=clamp((fy-a[1])/((b[1]-a[1])||1)),l=a[2]+(b[2]-a[2])*t;uc.style.transform=`translate(${a[0]+(b[0]-a[0])*t}px,${fy}px)`;$('#r2').style.strokeDashoffset=ray.L-l;
 const bo=bolum.findLast(b=>b.y<f)||bolum[0],pa=parts.findLast(p=>p.y<f)||parts[0],h=(bo.e.id==='kural'?pa.e:bo.e);const hv=h.dataset.hl||bo.e.dataset.hl;uc.style.setProperty('--hl',`var(--${hv})`);K.style.setProperty('--hl',`var(--${hv})`);
 for(const q of his)if(!q.in&&q.y<s+vh*.72){q.in=1;q.e.classList.add('in')}
 $$('.top nav a').forEach(n=>n.classList.toggle('on',n.hash==='#'+bo.e.id));$('.totop').classList.toggle('in',s>vh);
 /* durak: yapışkan olan kendi bölümünde ekranla yürür */
 const P=D.map(q=>{if(q.k!=='adim')return q;const B=bolum[1],r=q.e.getBoundingClientRect();return{...q,y:r.top+s,c0:parts[0].y+parts[0].h*.5,c1:parts.at(-1).y+parts.at(-1).h*.55}});
 const c0=q=>q.c0??q.y+q.h/2,c1=q=>q.c1??q.y+q.h/2;let n=P.findLastIndex(q=>c0(q)<=f);n=Math.max(0,n);const A=P[n],Z=P[n+1];let u=0;if(Z&&f>c1(A)){const g=c0(Z)-c1(A),tut=Math.min(vh*.2,g*.3);u=clamp((f-c1(A)-tut)/((g-2*tut)||1))}
 const e=ease(u),k=Math.sin(Math.PI*u),git=u>.5?Z:A;const ca=A.x+A.w/2,cz=Z?Z.x+Z.w/2:ca,ya=A.y+A.h/2,yz=Z?Z.y+Z.h/2:ya;const kenar=ray[i-1][0]+(ray[i][0]-ray[i-1][0])*t;const mob=W<=780;let cx=ca+(cz-ca)*e,cy=ya+(yz-ya)*e;const ic=Math.abs(kenar-W/2)<9?cz:clamp(kenar,80,W-80);cx+=(ic-cx)*k*(mob?0:.9);const sc=1-.74*k;K.style.width=git.w+'px';K.style.height=git.h+'px';K.style.opacity=mob?clamp(1-1.9*k):1-.35*k;K.style.zIndex=u>.04&&u<.96?0:3;K.style.transform=`translate(${cx-git.w/2}px,${cy-git.h/2}px) scale(${sc})`;
 /* yazı */
 let ad=git.k;if(ad==='adim')ad=pa.e.dataset.s;const[dosya,kod,sonuc,muh]=KOD[ad]();let p;if(ad===git.k){const m=c0(git);p=clamp((f-(m-vh*.42))/(vh*.36));if(git===P[0])p=1}else p=clamp((f-pa.y-pa.h*.2)/(pa.h*.3));if(sakin)p=1;
 const sol=Math.round(kod.length*p),im=dosya+sol+kod;if(im!==son){son=im;$('b',K).textContent=dosya;$('em',K).textContent=`${kod.slice(0,sol).split('\n').length}. satır`;pre.innerHTML=renk(kod.slice(0,sol))+'<u></u>';alt.innerHTML=`<b>✓</b>${esc(sonuc)}`;alt.classList.toggle('in',p>=1);sl.classList.toggle('in',!!muh&&p>=1)}}
let bek=0;addEventListener('scroll',()=>{if(!bek)bek=requestAnimationFrame(()=>{bek=0;kare()})},{passive:true});
const ro=new ResizeObserver(()=>olc());ro.observe(document.body);addEventListener('resize',olc);
const io=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){x.target.src=x.target.dataset.src;io.unobserve(x.target)}}),{rootMargin:'900px'});$$('iframe').forEach(f=>io.observe(f));
addEventListener('message',e=>{if(e.data?.temrin==='hazir'&&$$('iframe').some(f=>f.contentWindow===e.source))yolla()});
document.addEventListener('click',e=>{const t=e.target,p=t.closest('[data-p]'),o=t.closest('[data-o]'),k=t.closest('[data-e]'),m=$('#menu');if(p){st.pal=p.dataset.p;boya()}if(o){const v=o.dataset.o;st.odak=st.odak.includes(v)?st.odak.filter(x=>x!==v):[...st.odak,v];odak();son='';kare()}if(k){st.ekran=k.dataset.e;sekme();yolla();son='';kare()}if(t.closest('.cap'))t.closest('.cap').remove();if(t.closest('#pal'))m.hidden=!m.hidden;else if(!t.closest('#menu'))m.hidden=true;$('#pal').setAttribute('aria-expanded',!m.hidden);if(t.closest('#gece')){st.mode=root.dataset.mode==='dark'?'light':'dark';boya()}if(t.closest('.totop'))scrollTo({top:0,behavior:sakin?'auto':'smooth'})});
addEventListener('keydown',e=>{if(e.key==='Escape'){$('#menu').hidden=true}});
$('.logo').innerHTML='<svg width="28" height="28" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="15" fill="#c7453a"/><rect x="10" y="10" width="44" height="44" rx="9" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M20 23h24M32 23v22" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>';$('.muh').innerHTML=seal(132);
hlAta();odak();sekme();boya();olc();new MutationObserver(()=>{if(!st.mode)boya()}).observe(root,{attributes:true,attributeFilter:['data-theme']});
}
