import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { parseTranscript } from '../src/transcript.mjs'

const load=relative=>readFileSync(new URL('../'+relative, import.meta.url),'utf8')
test('worked coaching reports quote the actual fictional dialogue',()=>{
  for(const [source, report] of [['invoices','coach-report'],['preview','preview-report']]) {
    const turns=parseTranscript(load('examples/'+source+'.txt'))[0].turns
    const doc=load('examples/'+report+'.md')
    const quotes=[...doc.matchAll(/“([^”]+)”/g)]
    assert.ok(quotes.length>=3)
    for(const [,quote] of quotes) assert.ok(turns.some(t=>t.text.includes(quote)),quote)
  }
})

test('local documentation links resolve and no development placeholder is published',()=>{
  for(const path of ['README.md','INPUTS.md','METHOD.md','CONTRIBUTING.md','examples/coach-report.md','examples/preview-report.md']) {
    const text=load(path)
    for(const [,url] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (url.startsWith('#') || url.startsWith('https://')) continue
      assert.ok(existsSync(new URL(url,new URL('../'+path,import.meta.url))),url)
    }
    assert.doesNotMatch(text,/\b(?:YOUR_USERNAME|TODO|FIXME)\b/)
  }
})
