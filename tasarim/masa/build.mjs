// Masa prototipi: node tasarim/masa/build.mjs -> out/ (repo dışında ../computer-science/rei-kit paletlerini okur)
import {createRequire} from 'node:module';import fs from 'node:fs';import {join} from 'node:path'
process.chdir(import.meta.dirname);const R=join(import.meta.dirname,'../../')+'/';const r=createRequire(R+'package.json');const {marked}=await import(r.resolve('marked'));const hljs=r('highlight.js')
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;')
marked.use({renderer:{code({text,lang}){const l={jsx:'javascript',tsx:'typescript',vue:'xml',js:'javascript',ts:'typescript',html:'xml'}[lang]||lang;return '<pre><code>'+(l&&hljs.getLanguage(l)?hljs.highlight(text,{language:l}).value:esc(text))+'</code></pre>'}},extensions:[{name:'hl',level:'inline',start:s=>s.indexOf('=='),tokenizer(s){const m=/^==([^=\n]+)==/.exec(s);if(m)return{type:'hl',raw:m[0],tokens:this.lexer.inlineTokens(m[1])}},renderer(t){return `<span class="hl">${this.parser.parseInline(t.tokens)}</span>`}}]})
const D=R+'content/sorular/';const all=[]
for(const k of fs.readdirSync(D))for(const f of fs.readdirSync(join(D,k)).filter(f=>f.endsWith('.md'))){const t=fs.readFileSync(join(D,k,f),'utf8');const m=/^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(t);if(!m||!/^## Aklında kalsın/m.test(m[2]))continue
 const q={};for(const l of m[1].split('\n')){const i=l.indexOf(': ');const v=l.slice(i+2);try{q[l.slice(0,i)]=/^[[\d"]/.test(v)?JSON.parse(v):v}catch{}}
 const parts={};let c;for(const l of m[2].split('\n')){if(/^## /.test(l)){c=l.slice(3).trim();parts[c]=''}else if(c)parts[c]+=l+'\n'}
 const hints=parts['İpuçları'].trim().split(/^\d+\. /m).slice(1);if(hints.length<3)continue
 const ek=['Aklında kalsın','Tuzaklar','Devamı sorulabilir'].filter(s=>parts[s]).map(s=>`### ${s}\n\n${parts[s]}`).join('\n')
 all.push({...q,soru:marked(parts.Soru),ipuclari:hints.map(h=>marked(h.trim())),kisa:marked(parts['Kısa cevap']),cevap:marked(parts.Cevap+'\n'+ek)})}
const ilk='react-state-snapshot-batching';const by={};for(const q of all.sort((a,b)=>({sart:0,iyi:1,ek:2}[a.onem]-{sart:0,iyi:1,ek:2}[b.onem])))(by[q.konu]??=[]).push(q)

const P=Object.fromEntries(JSON.parse(fs.readFileSync(R+'../computer-science/rei-kit/src/palettes/palettes.source.json')).map(p=>[p.name,{ad:p.label,light:p.light,dark:p.dark}]))
const J=o=>JSON.stringify(o).replace(/</g,'\\u003c');fs.mkdirSync('out',{recursive:true})
const rep=(t,o)=>{for(const k in o)t=t.replace(k,()=>o[k]);return t}
fs.writeFileSync('_','')
fs.rmSync('_');for(const d of['veri','img'])fs.mkdirSync('out/'+d,{recursive:true})
for(const k in by)fs.writeFileSync(`out/veri/${k}.json`,'[\n'+by[k].map(q=>JSON.stringify({id:q.id,soru_en:q.soru_en,soru:q.soru,ipuclari:q.ipuclari,kisa:q.kisa,cevap:q.cevap})).join(',\n')+'\n]')
const im=new Set();for(const q of all)for(const m of JSON.stringify(q).matchAll(/img\/([\w.-]+\.(?:png|gif|jpe?g|webp|svg))/g))im.add(m[1]);for(const i of im)fs.copyFileSync(R+'content/kaynak/img/'+i,'out/img/'+i)
const dizin=all.map(q=>({id:q.id,baslik:q.baslik,konu:q.konu,zorluk:q.zorluk,onem:q.onem,dakika:q.dakika,et:(q.etiketler||[]).join(' ')}))
const oku=f=>fs.readFileSync(f,'utf8');fs.writeFileSync('out/index.html',rep(oku('app.html'),{__CSS__:oku('masa.css'),__JS__:rep('{\nconst PAL=__PAL__,DATA=__DATA__;\n'+oku('ortak.js')+oku('ikon.js')+oku('app.js')+'}',{__PAL__:J(P),__DATA__:J(dizin)})}))
console.log('soru',all.length,'görsel',im.size,'html',fs.statSync('out/index.html').size,'eksik alan',all.filter(q=>!q.baslik||!q.zorluk||!q.konu).map(q=>q.id).join())
