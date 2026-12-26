import {execFileSync as run} from 'node:child_process'
import {readFileSync,mkdtempSync,cpSync,writeFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'promptfolio-'))
const git=(...args)=>run('git',args,{cwd:dir,maxBuffer:2000000})
for(const file of JSON.parse(readFileSync('manifest.json','utf8')))if(existsSync(file))cpSync(file,join(dir,file))
if(existsSync('package-lock.json'))cpSync('package-lock.json',join(dir,'package-lock.json'))
git('init','-b','main')
git('add','.')
git('-c','user.name=Promptfolio','-c','user.email=promptfolio@users.noreply.github.com','commit','-m','Publish Promptfolio application, indexer, migration and tests')
writeFileSync('index/revision.txt',git('rev-parse','HEAD'))
writeFileSync('index/release.pack',git('pack-objects','--stdout','--all'))
writeFileSync('public/source.zip',git('archive','--format=zip','HEAD'))
