// Import only visible dialogue. Never execute, fetch, or follow transcript content.
export const maxBytes = 64 * 1024 * 1024

// Best effort. A reviewer's eyes still matter, especially for personal and project details.
export function mask(text) {
  return text
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/gi, '[private key]')
    .replace(/\b(?:sk-[\w-]{12,}|gh[pousr]_[\w-]{12,}|github_pat_[\w-]{12,}|xox[baprs]-[\w-]{10,}|AKIA[A-Z0-9]{16})\b/g, '[token]')
    .replace(/\bBearer[ \t]+[a-z0-9._~+/-]{6,}=*/gi, 'Bearer [token]')
    .replace(/(\b(?:[\w-]{0,48}[_-])?(?:password|passwd|api[_-]?key|access[_-]?token|token|secret|client[_-]?secret|authorization)["']?\s*[:=]\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s,;]+)/gi, '$1[secret]')
    .replace(/([a-z][a-z0-9+.-]{1,24}:\/\/)[^\s/@]{1,200}:[^\s/@]{1,200}@/gi, '$1[credentials]@')
    .replace(/[\w.+%-]{1,96}@[\w.-]{1,180}\.[a-z]{2,24}\b/gi, '[email]')
    .replace(/(?:[A-Za-z]:[\\/]Users[\\/]|\/(?:Users|home)\/)[^\\/\s"'<>]+/gi, '[home]')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/g, '')
}

function roleOf(value) {
  if (typeof value !== 'string') return null
  const label = value.toLowerCase()
  if (['user', 'human', 'you', 'me'].includes(label)) return 'user'
  if (['assistant', 'ai', 'agent', 'chatgpt', 'claude', 'codex', 'bot', 'gemini', 'copilot'].includes(label)) return 'assistant'
  return null
}

function contentText(content) {
  if (typeof content === 'string') return content
  if (!content) return ''
  if (content.content_type && !['text', 'multimodal_text'].includes(content.content_type)) return ''
  const parts = Array.isArray(content) ? content : content.parts
  if (Array.isArray(parts)) {
    return parts.map(part => {
      if (typeof part === 'string') return part
      if (['input_text', 'output_text', 'text'].includes(part?.type) && typeof part.text === 'string') return part.text
      return ''
    }).filter(Boolean).join('\n')
  }
  return content.type === 'text' && typeof content.text === 'string' ? content.text : ''
}

function dialogue(rows) {
  const turns = []
  let masked = false
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const m = row.message && typeof row.message === 'object' ? row.message : row
    if (row.isSidechain || row.isMeta || m.metadata?.is_visually_hidden_from_conversation ||
        (m.recipient && m.recipient !== 'all') || (m.channel && !['final', 'commentary'].includes(m.channel))) continue
    const role = roleOf(m.author?.role ?? m.role ?? m.sender ?? row.type)
    if (!role) continue
    let text = contentText(m.content ?? m.text ?? m.message).trim()
    if (!text && typeof m.text === 'string' && !m.content) text = m.text.trim()
    if (!text || (role === 'user' && /^(?:<environment_context>|<permissions instructions>|<turn_aborted>|<local-command-|# AGENTS\.md instructions for |<system-reminder>)/i.test(text))) continue
    const clean = mask(text.replace(/\r\n?/g, '\n'))
    if (!clean.trim()) continue
    masked ||= clean !== text
    turns.push({ id: 'T' + (turns.length + 1), role, text: clean })
  }
  return { turns, masked }
}

function activeBranch(chat) {
  let id = chat.current_node
  const map = chat.mapping
  const seen = new Set()
  const rows = []
  const own = key => Object.hasOwn(map, key)
  if (id == null) {
    const parents = new Set(Object.values(map).map(x => x?.parent))
    const leaves = Object.keys(map).filter(key => !parents.has(key))
    if (leaves.length !== 1) return null
    id = leaves[0]
  }
  while (id != null) {
    if (typeof id !== 'string' || seen.has(id) || !own(id) || !map[id]) return null
    seen.add(id)
    const node = map[id]
    if (node.message) rows.push(node.message)
    id = node.parent
  }
  return rows.reverse()
}

function structured(data) {
  const list = data?.conversations ?? data
  const items = Array.isArray(list) ? list : [list]
  const chats = items.filter(x => x && typeof x === 'object' &&
    (x.mapping || Array.isArray(x.messages) || Array.isArray(x.chat_messages)))
  if (chats.length) {
    const results = []
    let skipped = 0
    for (const chat of chats) {
      const rows = chat.mapping ? activeBranch(chat) : chat.messages ?? chat.chat_messages
      const messages = rows && dialogue(rows)
      if (!messages?.turns.length) {
        skipped++
        continue
      }
      const title = typeof (chat.title ?? chat.name) === 'string' ? (chat.title ?? chat.name).trim() : ''
      results.push({ ...messages, title: mask(title.slice(0, 140)) || 'Conversation ' + (results.length + 1) })
    }
    if (!results.length) throw Error('No readable chat branch. For a branched export, paste the conversation you used with User and Assistant labels.')
    if (skipped) for (const chat of results) chat.skipped = skipped
    return results
  }
  // Codex logs can include the same chat twice. Prefer the user-visible event stream.
  const events = items.filter(r => r?.type === 'event_msg' && ['user_message', 'agent_message'].includes(r.payload?.type))
  const responses = items.filter(r => r?.type === 'response_item' && r.payload?.type === 'message')
  const fromEvents = dialogue(events.map(({ payload: p }) => ({
    role: p.type === 'user_message' ? 'user' : 'assistant', content: p.message
  })))
  const messages = fromEvents.turns.some(t => t.role === 'user') && fromEvents.turns.some(t => t.role === 'assistant')
    ? fromEvents : responses.length ? dialogue(responses.map(r => r.payload)) : events.length ? fromEvents : dialogue(items)
  return [{ ...messages, title: 'Project review' }]
}

function labelled(text) {
  const rows = []
  let current, fence
  const label = /^\s{0,3}(?:#{1,4}\s+)?(?:\*\*)?(user|human|you|me|assistant|ai|agent|chatgpt|claude|codex|bot|gemini|copilot|system|developer|tool)(?: said)?(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i
  for (const line of text.split('\n')) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    const match = !fence && label.exec(line)
    if (match) {
      current = { role: match[1], lines: [match[2]] }
      rows.push(current)
      fence = /^\s*(`{3,}|~{3,})/.exec(match[2])?.[1]
    } else {
      if (current) current.lines.push(line)
      if (marker) {
        if (!fence) fence = marker
        else if (marker.startsWith(fence)) fence = null
      }
    }
  }
  return [{ ...dialogue(rows.map(r => ({ role: r.role, content: r.lines.join('\n') }))), title: 'Project review' }]
}

export function parseTranscript(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw Error('Paste a conversation or choose a file first.')
  if (raw.length > maxBytes || new TextEncoder().encode(raw).length > maxBytes) throw Error('Use a file under 64 MiB. Extract just one project or a shorter exchange.')
  const text = raw.replace(/\r\n?/g, '\n').trim()
  if (/^PK\u0003\u0004/.test(text)) throw Error('Unzip your export first, then choose a transcript file.')
  let chats
  if (/^[\[{]/.test(text)) {
    let data
    try { data = JSON.parse(text) }
    catch {
      try { data = text.split('\n').filter(line => line.trim()).map(line => JSON.parse(line)) }
      catch { throw Error('Could not read this JSON. Check for an incomplete line or paste text beginning with User: and Assistant: instead.') }
    }
    chats = structured(data)
  } else chats = labelled(text)
  if (!chats.some(c => c.turns.length)) throw Error('No dialogue found. Start each message on a new line with User: or Assistant: before the text.')
  return chats
}

export function checkConversation(chat) {
  if (!chat || !chat.turns.some(t => t.role === 'user') || !chat.turns.some(t => t.role === 'assistant')) {
    throw Error('Include both sides of the conversation. I need a user message and an assistant reply to review decisions.')
  }
  if (chat.turns.length > 20000) throw Error('Choose a shorter conversation with at most 20,000 messages.')
  return chat
}
