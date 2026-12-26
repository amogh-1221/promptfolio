import {readFileSync} from 'node:fs'
// Immutable, read-only Git snapshot of this release. No server-side Git or arbitrary paths.
const packet=(s:string)=>(s.length+4).toString(16).padStart(4,'0')+s
export function GET(req:Request){
 const sha=readFileSync(process.cwd()+'/index/revision.txt','utf8').trim()
 if(new URL(req.url).pathname.endsWith('/HEAD'))return new Response('ref: refs/heads/main\n')
 if(!new URL(req.url).pathname.endsWith('/info/refs'))return new Response(null,{status:404})
 return new Response(packet('# service=git-upload-pack\n')+'0000'+packet(sha+' HEAD\0symref=HEAD:refs/heads/main agent=promptfolio/1.0\n')+packet(sha+' refs/heads/main\n')+'0000',{headers:{'Content-Type':'application/x-git-upload-pack-advertisement','Cache-Control':'no-cache'}})
}
export function POST(req:Request){
 if(!new URL(req.url).pathname.endsWith('/git-upload-pack')||req.headers.get('content-type')!=='application/x-git-upload-pack-request')return new Response(null,{status:400})
 return new Response(new Uint8Array(Buffer.concat([Buffer.from('0008NAK\n'),readFileSync(process.cwd()+'/index/release.pack')])),{headers:{'Content-Type':'application/x-git-upload-pack-result','Cache-Control':'no-cache'}})
}