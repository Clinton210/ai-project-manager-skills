import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function run(args) {
  const script=fileURLToPath(new URL('../scripts/review.mjs',import.meta.url))
  return spawnSync(process.execPath,[script,...args],{encoding:'utf8'})
}

test('CLI requires a choice before reviewing an archive and never mixes conversations', t=>{
  const dir=mkdtempSync(join(tmpdir(),'apm-test-'))
  const file=join(dir,'synthetic.json')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const chats=['privateOne','privateTwo'].map((name,i)=>({
    title:'Subject '+i, messages:[{role:'user',content:'It must show '+name},{role:'assistant',content:'OK'}]
  }))
  writeFileSync(file,JSON.stringify(chats))
  const unclear=run([file])
  assert.equal(unclear.status,1)
  assert.match(unclear.stderr,/--chat/)
  assert.equal(unclear.stdout,'')
  const list=run([file,'--list'])
  assert.match(list.stdout,/2\. 2 messages · Subject 1/)
  assert.doesNotMatch(list.stdout,/private/)
  const selected=run([file,'--chat','2'])
  assert.match(selected.stdout,/privateTwo/)
  assert.doesNotMatch(selected.stdout,/privateOne/)
  const packet=run([file,'--chat','1','--packet'])
  assert.match(packet.stdout,/privateOne/)
  assert.doesNotMatch(packet.stdout,/privateTwo/)
  assert.match(packet.stderr,/Private export/)
  assert.doesNotMatch(run([file,'--chat','1','--summary']).stdout,/privateOne|privateTwo/)
  assert.equal(run([file,'--chat','2','--summary','--packet']).status,1)
  assert.equal(run([file,'--chat','0']).status,1)
  assert.equal(run([file,'--chat','3']).status,1)
})

test('distribution contains no remote JS, styles, fonts or remote submission endpoints',()=>{
  for(const name of ['index','AI-Project-Manager-Skills']) {
    const html=readFileSync(new URL('../docs/'+name+'.html',import.meta.url),'utf8')
    assert.match(html,/default-src 'none'/)
    assert.match(html,/script-src 'sha256-/)
    assert.doesNotMatch(html,/<script\s+src|<form[\s>]|<iframe|<link[^>]+href="https?:|@import\s|url\(['"]?https?:|navigator\.sendBeacon|localStorage|sessionStorage|indexedDB|fetch\(|new WebSocket|XMLHttpRequest/i)
    if(name==='index') assert.doesNotMatch(html,/<textarea|<input[\s>]/i)
  }
})
