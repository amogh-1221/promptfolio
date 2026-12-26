import {mcp,webInput} from './server.mjs'
import {search,rows,stats} from './engine.mjs'
import assert from 'node:assert/strict'
const endpoint=process.env.TEST_URL||'https://example.org/mcp'
async function rpc(method,params){
 const req=new Request(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})
 const res=await (process.env.TEST_URL?fetch(req):mcp(req))
 assert.equal(res.status,200)
 const data=await res.json()
 assert(!data.error,JSON.stringify(data.error))
 return data.result
}
await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'smoke',version:'1'}})
const {tools}=await rpc('tools/list',{})
assert.equal(tools.length,9)
const ids=rows.slice(0,5).map(r=>r.id),id=ids[0]
const args={search_prompts:{query:'email marketing'},get_prompt:{id},recommend_prompts:{id},compare_prompts:{ids},combine_prompts:{ids},optimize_prompt:{id}}
for(const {name} of tools){
 const r=await rpc('tools/call',{name,arguments:args[name]||{}})
 assert(!r.isError,name+JSON.stringify(r.content).slice(0,150))
 const d=r.structuredContent.data
 if(name==='get_prompt')assert.equal(d.text,rows[0].text)
 if(name==='compare_prompts')assert.equal(d.items.length,5)
 if(name==='recommend_prompts'||name==='search_prompts')assert(d.items.length&&d.items.every(p=>p.source&&p.text&&p.license&&p.relevance>0))
 console.log('PASS',name)
}
assert((await rpc('tools/call',{name:'get_prompt',arguments:{id:'0000000000000000'}})).isError)
assert(!webInput.safeParse({limit:999}).success)
assert.equal(rows.length,stats.raw-stats.duplicates-stats.qualityExcluded)
for(const mode of ['keyword','semantic','hybrid'])for(const query of ['professional video editing','review a codebase','build a production ready SaaS','advanced system design','email marketing']){
 const start=performance.now(),r=await search({query,mode})
 console.log(mode,query,r.total,r.items.slice(0,2).map(p=>p.title).join(' / '),Math.round(performance.now()-start),'ms')
 if(query==='email marketing')assert(r.total)
}
