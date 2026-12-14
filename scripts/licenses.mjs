import {readFile, writeFile, mkdir} from 'node:fs/promises'

const packages=['react','react-dom','scheduler','three','lucide-react','@fontsource/shippori-mincho','@fontsource/cinzel']
const terms=await Promise.all(packages.map(async pkg=>{
  const [manifest,license]=await Promise.all(['package.json','LICENSE'].map(name=>readFile('node_modules/'+pkg+'/'+name,'utf8')))
  return pkg+' '+JSON.parse(manifest).version+'\n\n'+license.trim()
}))
export const notices=terms.join('\n\n'+'─'.repeat(52)+'\n\n')
await mkdir('dist',{recursive:true})
await writeFile('dist/THIRD-PARTY-NOTICES.txt',notices+'\n')
