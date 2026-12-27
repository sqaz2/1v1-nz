// Decode a shared replay locally. No HTTP requests or live game needed.
import {readFileSync} from 'node:fs'
import {decode,check,report,tag} from '../../boards/runlog.mjs'

const arg=process.argv[2]||''
try{
  const isLink=x=>x.startsWith(tag)||x.includes('#'+tag)
  const data=isLink(arg)?arg:readFileSync(arg||0,'utf8').trim()
  const log=isLink(data)?await decode(data.split('#').at(-1)):
    check(JSON.parse(data.split('\nStreetline data\n').at(-1)))
  console.log(report(log))
}catch{
  console.error('Supply Streetline-run.txt or the full Streetline replay link.')
  process.exitCode=1
}
