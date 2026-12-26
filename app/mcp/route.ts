import {mcp} from '../../server.mjs'
export async function POST(r:Request){return mcp(r)}
export function GET(){return new Response(null,{status:405,headers:{Allow:'POST'}})}
