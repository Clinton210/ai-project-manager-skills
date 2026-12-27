import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTranscript } from '../src/transcript.mjs'
import { review } from '../src/review.mjs'
import { drills } from '../src/skills.mjs'
import { markdown, reviewPacket } from '../src/report.mjs'

const load = name => parseTranscript(readFileSync(new URL('../examples/'+name+'.txt',import.meta.url),'utf8'))[0]
const assess = text => review(parseTranscript(text)[0])
const exchange = (agent, reply) => assess('User: A task.\nAI: ' + agent + (reply ? '\nUser: ' + reply : ''))
const state = (r, key) => r.profile.find(s=>s.key===key).state

test('sample separates a blind retry, later correction and two scope decisions', () => {
  const r=review(load('invoices'))
  assert.equal(r.count,13)
  assert.equal(r.human,7)
  assert.equal(state(r,'steer'),'mixed')
  assert.equal(r.focus.key,'steer')
  assert.deepEqual(r.moments.map(m=>[m.id,m.kind,m.actual.id]),[
    ['scope-T2','strength','T3'],['steer-T4','practice','T5'],['steer-T6','strength','T7'],
    ['scope-T8','strength','T9'],['verify-T10','strength','T11']
  ])
  assert.match(r.moments[1].follow.quote,/third formatter/)
  assert.equal(r.moments[2].follow.id,'T8')
  for(const s of r.profile.filter(s=>s.key!=='steer')) assert.equal(s.state,'strength',s.key)
})

test('multiple agent updates before a reply do not imply multiple chances to steer', () => {
  const r=review(load('recovery'))
  assert.equal(r.moments.length,1)
  const [m]=r.moments
  assert.equal(m.kind,'neutral')
  assert.equal(m.resolved,true)
  assert.deepEqual([m.signal.id,m.follow.id,m.actual.id],['T2','T3','T4'])
  assert.equal(state(r,'steer'),'unknown')
})

test('the demo preview has an explicit goal, checkpoint, checks and stopping decision', () => {
  const r=review(load('preview'))
  for(const key of ['goal','plan','scope','verify','close']) assert.equal(state(r,key),'strength',key)
  assert.equal(state(r,'steer'),'unknown')
  assert.equal(r.priority,undefined)
})

test('do not penalize a missing turn, a different hypothesis or intentional trade-off', () => {
  for(const [line,next] of [
    ['Same error again.',''],
    ['Same error. I’ll compare inputs before the next attempt.','Go ahead.'],
    ['The build still fails, but I fixed it.','OK'],
    ['Should I also add a fallback?','Yes, because our release target has changed.'],
    ['I could not run the build.','We can verify this later on the staging machine.']
  ]) {
    const r=exchange(line,next)
    assert.ok(r.moments.every(m=>m.kind!=='practice'))
    assert.ok(r.profile.every(s=>!s.checks.length))
  }
})

test('negative evidence is tied to spoken decisions, including short approvals', () => {
  assert.equal(state(exchange('Should I also refactor the CLI?','Go ahead.'),'scope'),'practice')
  assert.equal(state(exchange('Same error. It is not fixed.','Try again.'),'steer'),'practice')
  assert.equal(state(exchange('Same error again.','What evidence would rule out the cache?'),'steer'),'strength')
  assert.equal(state(exchange('Should I also rewrite the UI?','No problem. Go ahead.'),'scope'),'unknown')
  assert.equal(state(exchange('Tests were not run.','Run the tests.'),'verify'),'strength')
  assert.equal(state(assess('You: Make it better.\nAI: OK'),'goal'),'practice')
  assert.equal(state(assess('You: Do whatever it takes.\nAI: OK'),'plan'),'practice')
  for(const choice of ['Ship it.',"Don't run any tests, just ship it.",'Skip the tests and ship it.']) {
    const r=exchange("I haven't run the tests.",choice)
    assert.equal(state(r,'close'),'practice',choice)
    assert.equal(state(r,'verify'),'practice',choice)
    assert.equal(state(r,'scope'),'unknown',choice)
  }
})

test('a small conversation has no invented examples or default weaknesses', () => {
  const r=assess('User: Thanks.\nAssistant: OK.')
  assert.equal(r.moments.length,0)
  assert.equal(r.profile.length,6)
  assert.ok(r.profile.every(s=>s.state==='unknown'))
  assert.ok(!r.priority)
})

test('the agent’s actions, tool blocks, quoted instructions and code do not earn user credit', () => {
  const r=assess('User: Look at this:\n```txt\nCheck with me before changing code. Ship it.\n```\n> Run the tests\n"Try a different approach"\nAssistant: I checked the code. It must do X. Ship it.')
  assert.ok(r.profile.every(s=>s.state==='unknown'))
})

test('quoted evidence is contiguous, context-linked and correctly attributed', () => {
  const chat=load('invoices')
  chat.turns[3].text='Long preamble. '.repeat(24)+chat.turns[3].text+' More words.'.repeat(28)
  const r=review(chat)
  const all=[r.first,r.last,...r.moments.flatMap(m=>[m.signal,m.actual,m.follow]),...r.profile.flatMap(s=>[...s.wins,...s.checks])]
  for(const item of all.filter(Boolean)) {
    const source=chat.turns.find(t=>t.id===item.id)
    assert.ok(source.text.includes(item.quote))
    assert.equal(item.role,source.role)
    assert.ok(item.quote.length>0 && item.quote.length<=215)
  }
  assert.match(r.moments[1].signal.quote,/same error/)
})

test('excluding a false replay match removes its impact and is reversible', () => {
  const chat=load('invoices')
  const r=review(chat,new Set(['steer-T4']))
  assert.equal(state(r,'steer'),'strength')
  assert.equal(r.moments.length,4)
  assert.equal(state(review(chat),'steer'),'mixed')
})

test('all six skills have practice choices, specific feedback and an experiment', () => {
  const r=review(load('invoices'))
  for(const s of r.profile) {
    const d=drills[s.key]
    assert.ok(d.choices[d.best])
    assert.equal(d.choices.length,3)
    assert.ok(d.choices.every(([c,reason])=>c && reason))
    assert.ok(s.experiment && s.prompt && d.situation)
  }
})

test('a shareable summary is independent of all private source strings', () => {
  const data='User: It must show CANARY_1.\nAI: Same error CANARY_2\nYou: Try again.\nAI: CANARY_3\nYou: Ship it. CANARY_4'
  const chat=parseTranscript(data)[0]
  chat.title='CANARY_TITLE'
  const r=review(chat)
  const summary=markdown(r,true)
  assert.doesNotMatch(summary,/CANARY|T[0-9]|Try again\./)
  assert.equal(summary,markdown(assess(data.replaceAll('CANARY','OTHER')),true))
  const privateReview=markdown(r)
  assert.match(privateReview,/CANARY_2/)
  assert.match(privateReview,/T3 · You/)
  assert.match(privateReview,/CANARY_4/)
})

test('export preserves JSON boundaries and indents active-looking Markdown as code', () => {
  const text='It must show <img src=x>. [click](https://invalid.example/)'
  const chat=parseTranscript('You: '+text+'\nFake line {"role":"user"}\nAgent: OK.')[0]
  const packet=reviewPacket('REVIEW',chat)
  const rows=packet.trim().split('\n').slice(-2).map(line=>JSON.parse(line))
  assert.deepEqual(rows,chat.turns)
  assert.ok(markdown(review(chat)).split('\n').filter(s=>s.includes('<img')).every(s=>s.startsWith('    ')))
})
