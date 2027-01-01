import {createRequire} from 'node:module';import fs from 'node:fs';import {join} from 'node:path'
const R=join(import.meta.dirname,'../../')+'/';const r=createRequire(R+'package.json');const {marked}=await import(r.resolve('marked'));const hljs=r('highlight.js')
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;')
marked.use({renderer:{code({text,lang}){const l={jsx:'javascript',tsx:'typescript',vue:'xml',js:'javascript',ts:'typescript',html:'xml'}[lang]||lang;return '<pre><code>'+(l&&hljs.getLanguage(l)?hljs.highlight(text,{language:l}).value:esc(text))+'</code></pre>'}},extensions:[{name:'hl',level:'inline',start:s=>s.indexOf('=='),tokenizer(s){const m=/^==([^=\n]+)==/.exec(s);if(m)return{type:'hl',raw:m[0],tokens:this.lexer.inlineTokens(m[1])}},renderer(t){return `<span class="hl">${this.parser.parseInline(t.tokens)}</span>`}}]})
const D=R+'content/sorular/';const all=[]
for(const k of fs.readdirSync(D))for(const f of fs.readdirSync(join(D,k)).filter(f=>f.endsWith('.md'))){const t=fs.readFileSync(join(D,k,f),'utf8');const m=/^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(t);if(!m||/!\[/.test(m[2])||!/^## Aklında kalsın/m.test(m[2]))continue
 const q={};for(const l of m[1].split('\n')){const i=l.indexOf(': ');const v=l.slice(i+2);try{q[l.slice(0,i)]=/^[[\d"]/.test(v)?JSON.parse(v):v}catch{}}
 const parts={};let c;for(const l of m[2].split('\n')){if(/^## /.test(l)){c=l.slice(3).trim();parts[c]=''}else if(c)parts[c]+=l+'\n'}
 const hints=parts['İpuçları'].trim().split(/^\d+\. /m).slice(1);if(hints.length<3)continue
 const ek=['Aklında kalsın','Tuzaklar','Devamı sorulabilir'].filter(s=>parts[s]).map(s=>`### ${s}\n\n${parts[s]}`).join('\n')
 all.push({...q,soru:marked(parts.Soru),ipuclari:hints.map(h=>marked(h.trim())),kisa:marked(parts['Kısa cevap']),cevap:marked(parts.Cevap+'\n'+ek)})}
const ilk='react-state-snapshot-batching';const by={};for(const q of all.sort((a,b)=>({sart:0,iyi:1,ek:2}[a.onem]-{sart:0,iyi:1,ek:2}[b.onem])))(by[q.konu]??=[]).push(q)
const N=+process.argv[2]||4;const pick=[];for(let i=0;i<N;i++)for(const k in by)if(by[k][i])pick.push(by[k][i]);if(!pick.some(q=>q.id===ilk))pick.push(all.find(q=>q.id===ilk));pick.sort((a,b)=>(b.id===ilk)-(a.id===ilk))
const P=Object.fromEntries(JSON.parse(fs.readFileSync(R+'../computer-science/rei-kit/src/palettes/palettes.source.json')).map(p=>[p.name,{ad:p.label,light:p.light,dark:p.dark}]))
const J=o=>JSON.stringify(o).replace(/</g,'\\u003c');fs.mkdirSync('out',{recursive:true})
const rep=(t,o)=>{for(const k in o)t=t.replace(k,()=>o[k]);return t}
fs.writeFileSync('out/app.html',rep(fs.readFileSync('app.html','utf8'),{__CSS__:fs.readFileSync('app.css','utf8'),__JS__:rep(fs.readFileSync('app.js','utf8'),{__PAL__:J(P),__DATA__:J(pick)})}))
if(fs.existsSync('site.html'))fs.writeFileSync('out/index.html',rep(fs.readFileSync('site.html','utf8'),{__CSS__:fs.readFileSync('site.css','utf8'),__JS__:rep(fs.readFileSync('site.js','utf8'),{__PAL__:J(P)})}))
console.log('hazır soru',all.length,'örnekte',pick.length,Object.entries(by).map(([k,v])=>k+':'+v.length).join(' '),fs.statSync('out/app.html').size)
