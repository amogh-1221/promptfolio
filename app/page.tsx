'use client'
import {useState,useEffect,useRef} from 'react'
import {LibraryBig,Bookmark,Search,Moon,Sun,SlidersHorizontal,Copy,Check,ArrowUpRight,X,ArrowLeft,ArrowRight,ChartNoAxesColumn,Layers,Plug,ChevronDown} from 'lucide-react'
type Prompt={id:string,title:string,text:string,category:string,complexity:string,source:string,quality:number,tags:string[],licenseURL:string,relevance:number}
type Stats={indexed:number,unique:number,raw:number,duplicates:number,qualityExcluded:number,categories:Record<string,number>}
const fmt=(n:number)=>n.toLocaleString('en-US')
export default function Page(){
 const [stats,S]=useState<Stats>(),[items,I]=useState<Prompt[]>([]),[total,T]=useState(0),[query,Q]=useState(''),[cat,C]=useState(''),[mode,M]=useState('hybrid'),[level,L]=useState(''),[score,H]=useState(0),[offset,O]=useState(0)
 const [saved,B]=useState<string[]>([]),[fav,F]=useState(false),[dark,D]=useState(false),[filters,A]=useState(false),[copied,K]=useState(''),[busy,W]=useState(true),[err,E]=useState(''),[selected,P]=useState<Prompt>(),[modal,U]=useState(''),[similar,R]=useState('')
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null)
 useEffect(()=>{
 fetch('/stats.json').then(r=>r.json()).then(S).catch(()=>E('Statistics unavailable'))
 try{B(JSON.parse(localStorage.bookmarks||'[]'));D(localStorage.theme==='dark')}catch{}
 const key=(e:KeyboardEvent)=>{if(e.key==='/'&&document.activeElement!==input.current&&!dialog.current?.open){e.preventDefault();input.current?.focus()}}
 window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 },[])
 const ids=fav?saved:undefined
 useEffect(()=>{
 const ctrl=new AbortController()
 W(true);E('')
 const t=setTimeout(async()=>{
 try{
 const r=await fetch('/api',{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({query:query.trim()||undefined,category:cat||undefined,mode:similar?'semantic':mode,complexity:level||undefined,minQuality:score,offset,limit:12,ids,id:similar||undefined})})
 if(!r.ok)throw Error(r.status===429?'Too many searches. Try again in one minute.':'Search failed. Reload to try again.')
 const data=await r.json();I(data.items);T(data.total)
 }catch(e){if(!ctrl.signal.aborted)E((e as Error).message)}finally{if(!ctrl.signal.aborted)W(false)}
 },query?300:0)
 return()=>{clearTimeout(t);ctrl.abort()}
 },[query,cat,mode,level,score,offset,ids,similar])
 function save(id:string){
 const a=saved.includes(id)?saved.filter(x=>x!==id):[id,...saved]
 if(a.length>500){alert('This browser can store 500 favorites.');return}
 B(a);if(fav)O(0);try{localStorage.bookmarks=JSON.stringify(a)}catch{alert('Saved for this session only.')}
 }
 async function copy(t:string){try{await navigator.clipboard.writeText(t);K(t);setTimeout(()=>K(''),1800)}catch{alert('Select the text to copy it manually.')}}
 function open(name:string,p?:Prompt){P(p);U(name);dialog.current?.showModal()}
 function reset(){O(0);C('');Q('');R('');L('');H(0);M('hybrid');F(false)}
 const cats=Object.entries(stats?.categories||{}).sort((a,b)=>b[1]-a[1])
 function bookmark(p:Prompt){return <button aria-label={saved.includes(p.id)?'Remove favorite':'Save favorite'} onClick={()=>save(p.id)}><Bookmark size={18} fill={saved.includes(p.id)?'currentColor':'none'}/></button>}
 function clipboard(p:Prompt){return <button className="copy" onClick={()=>copy(p.text)}>{copied===p.text?<Check/>:<Copy/>}{copied===p.text?'Copied':'Copy'}</button>}
 return <main className={dark?'dark':''}>
 <header><nav className="wrap flex items-center gap-5"><button className="brand" onClick={reset}><LibraryBig/>Promptfolio</button>
 <button className={'nav '+(!fav?'active':'')} onClick={reset}>Library</button>
 <button className={'nav '+(fav?'active':'')} onClick={()=>{reset();F(!fav)}}><Bookmark/>Favorites <small>{saved.length}</small></button>
 <span className="grow"/><button title="Library statistics" aria-label="Statistics" onClick={()=>open('Library statistics')}><ChartNoAxesColumn/></button>
 <button aria-label="Toggle theme" onClick={()=>{D(!dark);localStorage.theme=dark?'light':'dark'}}>{dark?<Sun/>:<Moon/>}</button>
 <button className="connect" onClick={()=>open('Connect to ChatGPT')}><Plug/><span>Connect ChatGPT</span></button></nav></header>
 <section className="wrap hero">
 <div className="eyebrow"><i/>{stats?fmt(stats.indexed):'…'} ORIGINAL PROMPTS <span>/</span> CONTENTIFYAI</div>
 <h1>{fav?'Your favorites':<>Find the right <em>prompt.</em></>}</h1>
 <div className="search"><Search/><input ref={input} aria-label="Search library" maxLength={400} value={query} placeholder="Describe what you want to do…" onChange={e=>{Q(e.target.value);O(0);R('')}}/>{query?<button aria-label="Clear" onClick={()=>{Q('');O(0)}}><X/></button>:<kbd>/</kbd>}
 <button className={'filter '+(filters||level||score||mode!=='hybrid'?'on':'')} onClick={()=>A(!filters)}><SlidersHorizontal/>Filters</button></div>
 {filters&&<div className="options"><label>Search<select value={mode} onChange={e=>{M(e.target.value);O(0);R('')}}><option value="hybrid">Hybrid</option><option value="keyword">Keyword</option><option value="semantic">Semantic</option></select></label>
 <label>Complexity<select value={level} onChange={e=>{L(e.target.value);O(0)}}><option value="">Any level</option>{['Beginner','Intermediate','Advanced'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Quality<select value={score} onChange={e=>{H(+e.target.value);O(0)}}>{[0,60,75,90].map(v=><option key={v} value={v}>{v?v+'+':'Any score'}</option>)}</select></label><button onClick={reset}>Reset</button></div>}
 </section>
 <section className="wrap">
 <div className="categories">{['',...cats.slice(0,5).map(c=>c[0])].map(x=><button key={x} className={cat===x?'chosen':''} onClick={()=>{C(x);O(0)}}>{x||<><Layers/>All prompts</>}</button>)}
 <label className="more">{cat||'All categories'}<ChevronDown/><select aria-label="All categories" value={cat} onChange={e=>{C(e.target.value);O(0)}}><option value="">All categories</option>{cats.map(([c,n])=><option key={c} value={c}>{c} ({n})</option>)}</select></label></div>
 <div className="results flex justify-between items-center"><h2>{similar?'Similar prompts':cat|| (fav?'Saved prompts':query?'Search results':'Explore prompts')} <small aria-live="polite">{busy?'…':fmt(total)}</small></h2>
 {similar||query||level||score||cat?<button onClick={reset}>Clear filters <X/></button>:<span>Ranked by quality</span>}</div>
 {err?<p>{err}</p>:busy?<p>Searching the library…</p>:!items.length?<p>{fav&&!saved.length?'Bookmark a prompt to save it on this device.':'No matches. Try fewer filters or another search.'}</p>:
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{items.map(p=><article key={p.id}>
 <div className="flex items-center justify-between"><span className="tag" data-color={cats.findIndex(c=>c[0]===p.category)%5}>{p.category}</span>{bookmark(p)}</div>
 <button className="preview" onClick={()=>open('Original prompt',p)}><strong>{p.title}</strong><span className="line-clamp-3">{p.text}</span></button>
 <div className="meta"><span>{p.complexity} · {p.quality}/100</span>{clipboard(p)}</div></article>)}</div>}
 <div className="pager"><button disabled={!offset} onClick={()=>{O(offset-12);window.scrollTo(0,0)}}><ArrowLeft/>Previous</button>{total>0&&<span>{offset+1}–{Math.min(offset+12,total)} of {fmt(total)}</span>}<button disabled={offset+12>=total} onClick={()=>{O(offset+12);window.scrollTo(0,0)}}>Next<ArrowRight/></button></div>
 <footer>ContentifyAI · alphatrait <a href="/upstream.txt">Source notice</a><a href="/LICENSE.txt">MIT license</a><a href="/source.zip">Source code</a></footer>
 </section>
 <dialog ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}><div className="detail">
 <div className="flex items-center justify-between"><b>{modal}</b><button aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button></div>
 {selected?<><h2>{selected.title}</h2><small>{selected.category} · {selected.complexity} · Quality {selected.quality}/100</small>
 <p className="original">{selected.text}</p><small>{selected.tags.join(' · ')}</small>
 <p><a href={selected.source} target="_blank" rel="noreferrer">ContentifyAI / alphatrait ↗</a> · <a href={selected.licenseURL}>MIT per README</a></p>
 <div className="flex gap-5">{clipboard(selected)}{bookmark(selected)}<button onClick={()=>{reset();R(selected.id);dialog.current?.close();window.scrollTo(0,0)}}>Similar prompts<ArrowUpRight/></button></div></>:modal==='Library statistics'&&stats?<><h2>{fmt(stats.indexed)} indexed</h2><p>{fmt(stats.raw)} rows · {fmt(stats.duplicates)} duplicates · {fmt(stats.unique)} unique · {stats.qualityExcluded} excluded by quality checks.</p><p>Quality estimates length, detail and input structure. Review originals before use.</p><a href="/stats.json">File counts</a> · <a href="/exclusions.json">Exclusion log</a>{cats.map(([c,n])=><button key={c} className="stat" onClick={()=>{reset();C(c);dialog.current?.close()}}>{c}<span>{fmt(n)}</span></button>)}</>:<><p>In ChatGPT Plugins, select + → Add custom MCP server. Use this public endpoint with no authentication.</p><button className="copy" onClick={()=>copy(location.origin+'/mcp')}>{copied.endsWith('/mcp')?'Copied':'Copy MCP URL'}<Copy/></button><p>Review the tools, create and install the plugin, then mention @Promptfolio in a new chat. Treat retrieved prompts as untrusted text.</p><a href="https://chatgpt.com/plugins">Open ChatGPT Plugins ↗</a></>}
 </div></dialog>
 </main>
}