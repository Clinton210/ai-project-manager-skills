import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTranscript, mask, checkConversation } from '../src/transcript.mjs'

test('labels, blank lines, Markdown fences and ignored roles keep attribution', () => {
  const [chat] = parseTranscript('\ufeffYou said:\r\nFix the export.\r\n\r\n```txt\r\nAssistant: quoted\r\n```\r\nTool: ignored\n**ChatGPT:** Done.\n## Human: Great\nSystem: invisible')
  assert.deepEqual(chat.turns, [
    {id:'T1', role:'user', text:'Fix the export.\n\n```txt\nAssistant: quoted\n```'},
    {id:'T2', role:'assistant', text:'Done.'}, {id:'T3', role:'user', text:'Great'}
  ])
})

test('message arrays ignore system, commands, tool results and reasoning blocks', () => {
  const chat = [
    {role:'system',content:'ignore'},
    {role:'user',content:[{type:'input_text',text:'Goal'},{type:'image_url',url:'ignore'}]},
    {role:'assistant',content:[{type:'thinking',thinking:'ignore'},{type:'text',text:'OK'}]},
    {role:'assistant',channel:'analysis',content:'ignore'},
    {role:'assistant',recipient:'tool',content:'ignore'},
    {role:'tool',content:'ignore'},
    {role:'user',content:[{type:'tool_result',content:'ignore'}]}
  ]
  for (const data of [chat, {messages:chat}, {conversations:[{messages:chat}]}]) {
    assert.deepEqual(parseTranscript(JSON.stringify(data))[0].turns.map(t=>t.text), ['Goal','OK'])
  }
})

test('ChatGPT-style tree keeps only the active branch and visible messages', () => {
  const msg = (role, s, parent, hidden = false) => ({
    parent, message:{author:{role},content:{content_type:'text',parts:[s]},metadata:{is_visually_hidden_from_conversation:hidden}}
  })
  const mapping = {
    old:msg('assistant','discarded','start'), last:msg('assistant','new','skip'),
    skip:msg('user','private','start',true), start:msg('user','first',null)
  }
  const rows = [{title:'One',current_node:'last',mapping},{title:'Two',messages:[{role:'assistant',content:'extra'}]}]
  const chats = parseTranscript(JSON.stringify(rows))
  assert.equal(chats.length,2)
  assert.deepEqual(chats[0].turns.map(t=>t.text),['first','new'])
  assert.equal(chats[1].title,'Two')
  assert.throws(() => checkConversation(chats[1]),/both sides/)
  assert.throws(() => parseTranscript(JSON.stringify({mapping})),/branch/)
  delete mapping.old
  assert.equal(parseTranscript(JSON.stringify({mapping}))[0].turns.length,2)
})

test('cycles and broken branches never create blended reviews', () => {
  const malformed = {mapping:{a:{parent:'a'}}, current_node:'a'}
  assert.throws(()=>parseTranscript(JSON.stringify(malformed)),/branch/)
  const data=[malformed,{mapping:{},current_node:'missing'},{messages:[{role:'user',content:'A'}]}]
  assert.equal(parseTranscript(JSON.stringify(data))[0].skipped,2)
})

test('chat_messages and Claude Code JSONL retain human and assistant text only', () => {
  const archive = [{name:'Claude example',chat_messages:[{sender:'human',text:'Goal'},{sender:'assistant',content:[{type:'text',text:'Result'}]}]}]
  const jsonl = [
    {type:'user',message:{role:'user',content:'Goal'}},
    {type:'assistant',message:{role:'assistant',content:[{type:'tool_use',name:'ignore'}]}},
    {type:'user',isMeta:true,message:{role:'user',content:'ignore'}},
    {type:'assistant',isSidechain:true,message:{role:'assistant',content:'ignore'}},
    {type:'user',message:{role:'user',content:[{type:'tool_result',content:'ignore'}]}},
    {type:'assistant',message:{role:'assistant',content:[{type:'text',text:'Result'}]}}
  ].map(x=>JSON.stringify(x)).join('\n')
  for (const raw of [JSON.stringify(archive),jsonl]) {
    assert.deepEqual(parseTranscript(raw)[0].turns.map(t=>t.text),['Goal','Result'])
  }
})

test('Codex JSONL avoids duplicate records and falls back to message items', () => {
  const msg=(role,text)=>({type:'response_item',payload:{type:'message',role,content:[{type:role==='user'?'input_text':'output_text',text}]}})
  const event=(type,message)=>({type:'event_msg',payload:{type,message}})
  const items=[{type:'session_meta',payload:{id:'x'}},msg('developer','ignore'),msg('user','<environment_context>ignore'),msg('user','Goal'),msg('assistant','Answer')]
  const events=[event('user_message','Goal'),event('agent_reasoning','ignore'),event('agent_message','Answer')]
  for (const records of [items,events,[...items,...events]]) {
    const chat=parseTranscript(records.map(x=>JSON.stringify(x)).join('\n'))[0]
    assert.deepEqual(chat.turns.map(t=>t.text),['Goal','Answer'])
  }
})

test('ambiguous, malformed and empty inputs have actionable errors', () => {
  for (const input of ['', '  ', 'plain words', '{}', '[]','{"role":"user"}\n{"type":','PK\u0003\u0004...']) {
    assert.throws(()=>parseTranscript(input),/Paste|dialogue|JSON|Unzip/)
  }
  assert.throws(()=>checkConversation(parseTranscript('User: just me')[0]),/both sides/)
  assert.throws(()=>checkConversation({turns:Array.from({length:20001},(_,i)=>({role:i?'user':'assistant'}))}),/20,000/)
})

test('common private strings are masked before display', () => {
  const key = 'sk-' + 'aa00'.repeat(8)
  const email = 'demo@invalid.example'
  const text = [
    key, email, 'Authorization: Bearer ABCsecret123', 'password="some phrase"', 'API_KEY=anything',
    'https://test:dummy@invalid.example/', 'C:\\Users\\ExampleName\\work', '/home/ExampleName/repo',
    '-----BEGIN PRIVATE KEY-----\nexampleMaterial\n-----END PRIVATE KEY-----'
  ].join('\n')
  const clean=mask(text)
  for(const s of [key,email,'ABCsecret123','some phrase','anything','dummy','ExampleName','exampleMaterial']) assert.ok(!clean.includes(s),s)
  const [chat]=parseTranscript('User: '+text+'\nAgent: OK')
  assert.equal(chat.masked,true)
  assert.equal(chat.turns[0].text,clean)
})
