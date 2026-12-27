import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'
import {sports} from '../boards/sports.mjs'
import {replay,resultLabel} from '../boards/duel.mjs'
import {key} from '../boards/profile.mjs'

const file=path=>new URL('../'+path,import.meta.url)
const read=path=>readFileSync(file(path),'utf8')
test('both listings boot the same local modules and point to the right sport',()=>{
  const home=read('index.html'),map=read('sitemap.xml')
  const visited=new Set()
  function visit(path){
    if(visited.has(path))return
    visited.add(path)
    assert(statSync(file('boards/'+path)).size>0,path)
    if(path.endsWith('.mjs')){
      for(const [,child] of read('boards/'+path).matchAll(/from ['"]\.\/([^'"]+)['"]/g))visit(child)
    }
    if(path.endsWith('.css')){
      for(const [,asset] of read('boards/'+path).matchAll(/url\(([^)]+)\)/g))visit(asset)
    }
  }
  for(const sp of sports){
    const route=sp.title.toLowerCase()+'/',html=read(route+'index.html')
    assert(home.includes('href="/'+route+'"'))
    assert(map.includes('<loc>https://1v1.nz/'+route+'</loc>'))
    assert(html.includes('data-sport="'+sp.id+'"'))
    assert(html.includes('<base href="/boards/">'))
    assert(html.includes('<script src="game.mjs" type="module">'))
    for(const [,path] of html.matchAll(/(?:src|href)="([^":/][^":]*)"/g))visit(path)
    visit(sp.art+'.webp')
    visit(sp.id==='snow'?'title.svg':sp.id+'.svg')
  }
  visit('range.webp')
  for(const module of ['tour','gestures','profile','duel','daily','career','render','shell'])assert(visited.has(module+'.mjs'),module)
})
test('classic remains accessible and uses its own save slot',()=>{
  assert(read('boards/shell.mjs').includes('href="/frostline/classic/"'))
  assert(read('frostline/classic/index.html').includes("localStorage.getItem('frostline-v1')"))
  assert.notEqual(key,'frostline-v1')
})
test('published v1 fixtures keep their exact results across engine updates',()=>{
  const snow=replay('ride1.AwGmUQ-uNQ')
  assert.equal(snow.id,0)
  assert.equal(resultLabel(snow),'0:40.69')
  const skate=replay('ride1.J'+'ChICloB-3BkgB'.repeat(18))
  assert.equal(skate.id,9)
  assert.equal(skate.mark,4703)
})
