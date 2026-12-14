// The live app is built from dist alone. Catch missing Vite chunks and card
// variants before the production upload, including when running locally.
import { readFile, stat, writeFile } from 'node:fs/promises'
import { arcana } from '../src/arcana.ts'

const { WORKERS_CI, WORKERS_CI_BRANCH: branch, WORKERS_CI_COMMIT_SHA: commit } = process.env
if (WORKERS_CI === '1') {
  if (branch !== 'main') throw Error('Production builds require the main branch')
  if (!/^[a-f0-9]{40}$/.test(commit ?? '')) throw Error('Expected a Git commit SHA')
}

const index = await readFile('dist/index.html','utf8')
const files = new Set(['_headers', 'THIRD-PARTY-NOTICES.txt'])
for (const [,file] of index.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) files.add(file)
if (![...files].some(file=>file.endsWith('.js'))) throw Error('Missing JavaScript entry in dist')
for (const size of ['', 'stage/', 'thumb/']) {
  files.add('art/'+size+'back.webp')
  for (const {id} of arcana) files.add('art/'+size+'deck/'+String(id).padStart(2,'0')+'.webp')
}
await Promise.all([...files].map(async file=>{
  const entry=await stat('dist/'+file)
  if(!entry.isFile() || !entry.size) throw Error('Invalid production file '+file)
}))
console.log('Production checks passed for '+arcana.length+' cards and their web assets.')

// Only the public Git revision is exposed. Never serialize environment variables.
if (WORKERS_CI === '1') {
  await writeFile('dist/version.json',JSON.stringify({commit})+'\n')
}
