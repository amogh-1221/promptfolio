import {readFileSync} from 'node:fs'
import {tokens,expand,embed,dim,dot} from './words.mjs'
import postgres from 'postgres'
const read=name=>JSON.parse(readFileSync(process.cwd()+'/index/'+name+'.json','utf8'))
export const stats=JSON.parse(readFileSync(process.cwd()+'/public/stats.json','utf8'))
const b=readFileSync(process.cwd()+'/index/basis.bin')
const model=new Map(read('vocab').map((t,i)=>[t,new Float32Array(b.buffer,b.byteOffset+i*dim*4,dim)]))
const terms=read('terms')
export const rows=read('rows')
const index=new Map(),df=new Map()
export const docs=rows.map((p,i)=>{
 const list=terms[i].split(' '),set=new Set(list)
 for(const t of set)df.set(t,1+(df.get(t)||0))
 const d={p,set,title:new Set(tokens(p.title)),v:embed(list,model)}
 index.set(p.id,d)
 return d
})
const sql=process.env.DATABASE_URL?postgres(process.env.DATABASE_URL,{ssl:'require',prepare:false,max:2,idle_timeout:10}):null
function lookup(id){
 const d=index.get(id)
 if(!d)throw Error('Unknown prompt ID')
 return d
}
export const get=id=>({...lookup(id).p,relevance:1})
const cache=new Map()
export async function search({query='',category='',complexity='',minQuality=0,mode='hybrid',limit=6,offset=0,ids,id}={}){
 const k=JSON.stringify([query,category,complexity,minQuality,mode,limit,offset,ids,id])
 if(cache.has(k))return cache.get(k)
 const seed=id?lookup(id):null,keys=tokens(query),v=seed?.v||embed(expand(query),model)
 const allowed=ids?new Set(ids):null
 const weight=t=>Math.log((1+rows.length)/(1+(df.get(t)||0)))+1
 const total=keys.reduce((a,t)=>a+weight(t),0)||1
 const required=[
  [/(build|develop|production|launch|architect).*saas|saas.*(development|production|architecture)/i,/software development|building (a )?saas|saas development|software architecture|software deployment/i],
  [/code review|review.*code|audit.*code/i,/code review|review.{0,30}(source )?code\b|audit.{0,30}code|code quality/i],
  [/system design|distributed systems?/i,/system design|system architecture|distributed systems?|load balanc|microservice|scalable architecture/i],
  [/codebase|code review|review.*code\b/i,/codebase|code review|review.{0,45}code\b|code quality|refactor|source code/i],
  [/\bsaas\b/i,/\bsaas\b|software as a service/i],
  [/video edit|edit.*video/i,/video edit|edit.{0,36}video|post.production|editing footage/i],
  [/prompt engineering/i,/prompt engineering|language model prompts/i]
 ].filter(([trigger])=>trigger.test(query)).map(([,r])=>r)
 let ranked=[]
 const searching=!!(query.trim()||seed)
 let candidates=docs
 if(sql&&searching){
 const hits=await sql`select id from promptfolio.search(${keys.join(' | ')},${JSON.stringify([...v])}::extensions.vector,${mode},${category},${complexity},${minQuality})`
 candidates=hits.map(h=>lookup(h.id))
 }
 for(const d of candidates){
 const p=d.p
 if(id===p.id||(allowed&&!allowed.has(p.id))||(category&&category!==p.category)||(complexity&&complexity!==p.complexity)||p.quality<minQuality)continue
 if(required.some(r=>!r.test(p.title+' '+p.text)))continue
 let score=p.quality/100
 if(searching){
 const sem=mode==='keyword'?0:Math.max(0,dot(v,d.v))
 let lex=0
 if(mode!=='semantic')for(const t of keys)if(d.set.has(t))lex+=weight(t)*(d.title.has(t)?1:.78)/total
 if(mode==='keyword'&&!lex||mode==='semantic'&&sem<.22||mode==='hybrid'&&!lex&&sem<.42)continue
 score=mode==='keyword'?lex:mode==='semantic'?sem:.72*lex+.28*sem
 }
 ranked.push([p,score])
 }
 ranked.sort((a,b)=>b[1]-a[1]||b[0].quality-a[0].quality||a[0].id.localeCompare(b[0].id))
 // Surface distinct use cases first without losing variants on later pages.
 if(!searching&&!allowed){
 const used=new Set(),rest=[]
 ranked=ranked.filter(([p])=>{if(used.has(p.title)){rest.push([p,p.quality/100]);return false}used.add(p.title);return true}).concat(rest)
 }
 const result={...(required.length?{note:'Specialist terms required. Check the original for task fit. Never imply a related prompt covers missing requirements.'}:{}),total:ranked.length,offset,items:ranked.slice(offset,offset+limit).map(([p,r])=>({...p,relevance:+r.toFixed(4)}))}
 if(cache.size>=128)cache.delete(cache.keys().next().value)
 cache.set(k,result)
 return result
}
