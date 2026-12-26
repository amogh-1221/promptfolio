import {PGlite} from '@electric-sql/pglite'
import {vector} from '@electric-sql/pglite/vector'
import {docs} from './engine.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite({extensions:{vector}})
await db.exec('create role anon;create role authenticated;')
await db.exec(readFileSync('schema.sql','utf8'))
for(let i=0;i<docs.length;i+=250){
const batch=docs.slice(i,i+250).map(({p,set,v})=>({id:p.id,original:p,embedding:JSON.stringify([...v]),lex:[...set].join(' '),category:p.category,complexity:p.complexity,quality:p.quality}))
await db.query("insert into promptfolio.prompts select id,original,embedding::extensions.vector,to_tsvector('simple',lex),category,complexity,quality from jsonb_to_recordset($1) as t(id text,original jsonb,embedding text,lex text,category text,complexity text,quality int)",[JSON.stringify(batch)])
}
const res=await db.query("select id from promptfolio.search('marketing', $1::extensions.vector, 'hybrid','','',0)",[JSON.stringify([...docs[0].v])])
assert(res.rows.some(r=>r.id===docs[0].p.id))
console.log('Postgres vector + FTS passed',docs.length,res.rows.length)
await db.close()
