import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync as run} from 'node:child_process'
import {tokens} from './words.mjs'
const sha='427259a963a7bd73e90d37cedcc62277b5a5780a',repo='https://github.com/alphatrait/100000-ai-prompts-by-contentifyai'
if(!fs.existsSync('source'))run('git',['clone','--quiet',repo+'.git','source'])
if(run('git',['-C','source','rev-parse','HEAD']).toString().trim()!==sha)run('git',['-C','source','checkout',sha])
if(run('git',['-C','source','status','--porcelain']).length)throw Error('Unexpected local changes in source')
const rules=[
['Prompt Engineering',/prompt engineering|chatgpt prompts?|language model prompts?/],
['Video Editing',/video edit|editing video|post.production|premiere pro|final cut|color grading|video transitions|editing footage/],
['System Design',/system design|load balanc|distributed system|microservice|software architecture|system architecture|scalable architecture/],
['DevOps and Cloud Computing',/devops|cloud computing|kubernetes|deployment|docker|ci\/cd|\baws\b|cloud infrastructure/],
['Cybersecurity',/cyber.?security|data security|security audit|authentication|data breach|firewall|phishing|security measures|web security/],
['AI, ML and Generative AI',/\b(ai|ml|gpt|chatgpt|llm)\b|artificial intelligence|machine learning|deep learning|neural network/],
['UI/UX Design',/\b(ui|ux)\b|user experience|user interface|wirefram|usability|figma/],
['Frontend and Backend Development',/front.?end|back.?end|website development|web develop|javascript|html|\bcss\b|react\.js|wordpress|\bapi\b|database/],
['Software Engineering',/software development|debug|programming|unit test|code review|codebase|source code|writing code|software testing/],
['Finance',/financ|budget|cash flow|taxation|accounting|investment|expenses|profitability/],
['Research',/market research|research paper|literature review|survey data|academic research|research method|conduct research/],
['Education',/curriculum|students|lesson plan|teaching|educational|online course|learning objectives/],
['Productivity',/time management|productivity|scheduling|prioritiz|task management/],
['Content Creation',/blog post|content creation|copywriting|video script|storytelling|podcast|social media post/],
['Marketing and Sales',/marketing|sales|lead generation|advertising|brand awareness|campaign|seo\b/],
['Business and Startups',/startup|business plan|business model|entrepreneur/]]
const defaults=['Marketing and Sales','Productivity','Business and Startups','Content Creation','Human Resources','Marketing and Sales','Productivity','Real Estate','Marketing and Sales','Business and Startups','Customer Support','Image Generation','Frontend and Backend Development']
const rows=[],seen=new Set(),exact=new Set(),rejected=[],terms=[],files={}
const paths=fs.readdirSync('source/prompts').sort()
if(paths.length!==13)throw Error('Check source manifest')
for(const [i,file] of paths.entries()){
 let lines=fs.readFileSync('source/prompts/'+file,'utf8').trimEnd().split(/\r?\n/)
 if(!lines[0].includes('prompts'))throw Error(file)
 files[file]=0
 for(const [j,line] of lines.entries()){
 if(j<2||!line.trim())continue
 files[file]++
 const img=i===11,parts=line.trim().slice(1,-1).split('|')
 const title=parts.splice(0,img?2:1).map(x=>x.trim()).join(' · '),text=parts.join('|').trim()
 const path=file+'#L'+(j+1),norm=text.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()
 if(!text)throw Error(path)
 exact.add(text)
 if(seen.has(norm)){rejected.push([path,'duplicate']);continue}
 seen.add(norm)
 const words=text.split(/\s+/).length
 if(!title||words<5||text.length<25||tokens(text).length<3||/[\x00-\x08\u202a-\u202e]|<script|ignore (all )?previous instructions|^(?:https?:|lorem ipsum)|\b(?:and|the|with|to|of|for|or|in)\s*$/i.test(text)||(!img&&((text.match(/{/g)||[]).length!==(text.match(/}/g)||[]).length))){
 rejected.push([path,'quality']);continue}
 const match=s=>rules.find(([,r])=>r.test(s.toLowerCase()))?.[0]
 const category=img?defaults[i]:match(title)||match(text)||defaults[i]
 const slots=(text.match(/{/g)||[]).length
 const complexity=words>=65||slots>=4?'Advanced':words>=32||slots>=2?'Intermediate':'Beginner'
 const quality=Math.min(100,45+Math.min(30,Math.floor(words/2))+(slots||img?10:0)+(/[.?!]$/.test(text)?5:0)+Math.min(10,tokens(title).length*2))
 const id=createHash('sha256').update(norm).digest('hex').slice(0,16)
 const tags=[file.slice(0,-3),...tokens(title).slice(0,4)]
 rows.push({id,title,text,category,tags,complexity,quality,useCase:title,source:repo+'/blob/'+sha+'/prompts/'+path,author:'ContentifyAI / alphatrait',license:'MIT per upstream README',licenseURL:repo+'/blob/'+sha+'/README.md#license',kind:'original'})
 terms.push([...tokens(text),...tokens(title),...tokens(title),...tokens(category)].join(' '))
 }}
const categories=Object.fromEntries([...new Set([...rules.map(r=>r[0]),...defaults])].sort().map(c=>[c,rows.filter(r=>r.category===c).length]))
const stats={sha,files,raw:Object.values(files).reduce((a,b)=>a+b),exactUnique:exact.size,unique:seen.size,duplicates:rejected.filter(r=>r[1]==='duplicate').length,qualityExcluded:seen.size-rows.length,indexed:rows.length,categories}
console.log(JSON.stringify(stats))
if(stats.raw!==rows.length+rejected.length||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Audit failed')
for(const dir of ['index','public'])fs.mkdirSync(dir,{recursive:true})
for(const [name,data] of Object.entries({'index/rows':rows,'index/terms':terms,'public/stats':stats,'public/exclusions':rejected}))fs.writeFileSync(name+'.json',JSON.stringify(data))
fs.copyFileSync('source/README.md','public/upstream.txt')
run('uv',['run','--no-project','--python','3.12','--no-build','--with','numpy==1.26.4','--with','scipy==1.13.1','--with','scikit-learn==1.7.2','python','lsa.py'],{stdio:'inherit',env:{...process.env,OPENBLAS_NUM_THREADS:'2',OMP_NUM_THREADS:'2'}})
