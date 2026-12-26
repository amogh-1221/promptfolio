const stop=new Set("the and with that are what how from for this have can could please you your about give help need want best prompt prompts find create use which would using into any some more should provide assist professional relevant retrieve top like make get build building ready".split(" "))
export const tokens=s=>[...new Set((s.toLowerCase().match(/[a-z0-9]{2,}/g)||[]).filter(t=>!stop.has(t)).map(t=>t.length>5?t.replace(/(ing|ed|s)$/,""):t))]
export const dim=192
export function unit(v){
 let n=Math.hypot(...v)||1
 return Float32Array.from(v,x=>x/n)
}
export function embed(terms,model){
 let v=new Float32Array(dim)
 for(const t of terms){
  const w=model.get(t)
  if(w)for(let i=0;i<dim;i++)v[i]+=w[i]
 }
 return unit(v)
}
export function dot(a,b){
 let n=0
 for(let i=0;i<dim;i++)n+=a[i]*b[i]
 return n
}
export function expand(s){
 for(const group of ['saas software subscription startup','codebase code programming','review audit assessment','editing edit footage postproduction','architecture scalability distributed','revenue sales income','customers clients buyers','hire recruitment hiring','frontend html css interface','backend database server','bugs debugging errors','profit profitability earnings','ads advertising campaigns','video film footage','landing webpage website','security cybersecurity protection','seo ranking optimization','competitors competition competitive']){
 const words=group.split(' ')
 if(words.some(w=>s.toLowerCase().split(/\W+/).includes(w)))s+=' '+group
 }
 return tokens(s)
}