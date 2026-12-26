import {guard,webInput} from '../../server.mjs'
import {search} from '../../engine.mjs'
export async function POST(req:Request){
 const body=await guard(req)
 if(body instanceof Response)return body
 const a=webInput.safeParse(body)
 if(!a.success)return Response.json({error:'Invalid filters'},{status:400})
 try{return Response.json(await search(a.data as any))}
 catch{return Response.json({error:'Unavailable'},{status:503})}
}