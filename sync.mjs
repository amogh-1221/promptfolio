import postgres from 'postgres'
import {docs} from './engine.mjs'
import fs from 'node:fs'
if(!process.env.MIGRATION_URL)throw Error('Set MIGRATION_URL in local environment')
const db=postgres(process.env.MIGRATION_URL,{ssl:'require',prepare:false,max:1})
try{
await db.begin(async sql=>{
 await sql.unsafe(fs.readFileSync('schema.sql','utf8'))
 for(let i=0;i<docs.length;i+=100){
 const batch=docs.slice(i,i+100).map(({p,set,v})=>({id:p.id,original:p,embedding:JSON.stringify([...v]),lex:[...set].join(' '),category:p.category,complexity:p.complexity,quality:p.quality}))
 await sql`insert into promptfolio.prompts select id,original,embedding::extensions.vector,to_tsvector('simple',lex),category,complexity,quality from jsonb_to_recordset(${sql.json(batch)}) as t(id text,original jsonb,embedding text,lex text,category text,complexity text,quality int) on conflict(id) do update set original=excluded.original,embedding=excluded.embedding,lex=excluded.lex,category=excluded.category,complexity=excluded.complexity,quality=excluded.quality`
 }
})
}finally{await db.end()}
