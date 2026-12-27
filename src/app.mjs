// Bundled after the four pure modules. No transcript text ever enters HTML or URLs.
const $ = id => document.getElementById(id)
function node(tag, className, text) {
  const n = document.createElement(tag)
  if (className) n.className = className
  if (text != null) n.textContent = text
  return n
}
function action(text, handler, style = 'secondary') {
  const el = node('button', style, text)
  el.onclick = handler
  return el
}
function say(text) {
  clearTimeout(say.timer)
  $('status').textContent = text
  say.timer = setTimeout(() => { $('status').textContent = '' }, 2800)
}
function modal(title, ...items) {
  $('modal-title').textContent = title
  $('content').replaceChildren(...items)
  if (!$('modal').open) $('modal').showModal()
  $('modal').scrollTop = 0
}
$('close').onclick = () => $('modal').close()
$('modal').onclose = () => $('content').replaceChildren()
$('help').onclick = () => modal('How it works',
  node('h3', '', 'Review one project'),
  node('p', '', 'Open the downloaded file locally. Use the example or a conversation that includes the first request, your decisions, agent updates and the ending. Short exchanges are fine.'),
  node('h3', '', 'Read the evidence'),
  node('p', '', 'The tool looks for English phrases and nearby replies. It groups uninterrupted agent updates and checks for signs of recovery. It can miss sarcasm, wording, attachments, earlier context and changed goals. A match is a clue. An empty category is not a weakness.'),
  node('h3', '', 'Keep control of your data'),
  node('p', '', 'The tool makes no network requests and stores no history. Clear the review when done. Files, clipboard, browser extensions and device backups are outside its control. Some common secrets are masked, but read every export before sharing it.'),
  node('p', '', 'For interpretation in context, paste the review prompt into the original chat with your assistant. That service’s data rules apply.'),
  action('View the review prompt', () => textBox('Review prompt', prompts.review)))
function textBox(title, text) {
  const area = node('textarea')
  area.readOnly = true
  area.value = text
  area.setAttribute('aria-label', title)
  const control = action('Copy text', async () => {
    try {
      await navigator.clipboard.writeText(text)
      control.textContent = 'Copied'
    } catch {
      area.focus()
      area.select()
      control.textContent = 'Use Ctrl/Cmd + C'
    }
  }, 'primary')
  modal(title, area, control)
}
function save(name, text) {
  const link = node('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.download = 'ai-project-manager-skills-' + name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
function exportOptions() {
  modal('Export report',
    node('h3', '', 'With excerpts · private'),
    node('p', '', 'Includes quotes from the selected chat. Review for personal information and secrets. Your browser may add file paths to print headers.'),
    action('Save report .md', () => save('report.md', markdown(result, false, focus)), 'primary'),
    action('Print / PDF', () => {
      $('modal').close()
      window.print()
    }),
    node('h3', '', 'Quote-free summary'),
    node('p', '', 'Only built-in skill descriptions, assessments and a practice prompt. No source messages, identifiers, titles or file names.'),
    action('Save summary .md', () => save('summary.md', markdown(result, true, focus))),
    action('Preview summary', () => textBox('Quote-free summary', markdown(result, true, focus))),
    node('h3', '', 'Optional AI review'),
    node('p', '', 'Copy the prompt alone into your original project chat, or inspect a private transcript export to use with an assistant of your choice.'),
    action('View prompt only', () => textBox('Review prompt', prompts.review)),
    action('Inspect full export', () => {
      const data = reviewPacket(prompts.review, current)
      const area = node('textarea')
      area.readOnly = true
      area.spellcheck = false
      area.value = data
      area.setAttribute('aria-label', 'Full private transcript export')
      modal('Private · full conversation', node('p', '', 'This includes every imported message in the selected chat. Review it and remove sensitive details before giving it to any assistant. Use an assistant you trust and disable its tools. This file is saved only on your device.'),
        area, action('Save private transcript + prompt .txt', () => save('private.txt', data)))
    }))
}

let current, result, focus, choices, sampleMode, generation = 0
let excluded = new Set()
function viewChat(id) {
  const index = Number(id.slice(1)) - 1
  const turns = current.turns
  const lines = turns.slice(Math.max(0, index - 2), index + 3).map(item => {
    const el = node('div', 'transcript' + (item.id === id ? ' focus' : ''))
    el.append(node('b', 'speaker', item.id + ' · ' + speaker(item)), document.createTextNode(item.text))
    return el
  })
  const controls = node('div', 'row')
  if (index > 0) controls.append(action('← Earlier', () => viewChat(turns[Math.max(0, index - 4)].id)))
  if (index < turns.length - 1) controls.append(action('Later →', () => viewChat(turns[Math.min(index + 4, turns.length - 1)].id)))
  modal('Chat around ' + id, node('p', 'note', 'Imported messages only. The selected turn is highlighted.'), controls, ...lines)
  const center = $('content').querySelector('.focus')
  if (center.offsetTop > $('modal').clientHeight * .7) $('modal').scrollTop = center.offsetTop - 115
}
function quote(item) {
  const button = action('', () => viewChat(item.id), 'citation')
  button.title = 'Read this in context'
  button.append(node('span', 'speaker', item.id + ' · ' + speaker(item)), document.createTextNode(words(item)))
  return button
}
function cardHead(title, state) {
  const h = node('div', 'card-head')
  h.append(node('h2', '', title), node('span', 'badge ' + state, labels[state]))
  return h
}
function skillPanel(skill) {
  const card = node('article', 'panel')
  card.append(cardHead(skill.name, skill.state))
  if (skill.state === 'unknown') card.append(node('p', 'card-copy', 'No clear phrase matched. ' + skill.question))
  for (const [evidence, line] of [[skill.wins, skill.strength], [skill.checks, skill.caution]]) {
    if (!evidence.length) continue
    card.append(node('p', 'card-copy', line), quote(evidence[0]))
    if (evidence.length > 1) {
      const extra = node('details')
      const more = evidence.slice(1, 6)
      extra.append(node('summary', '', more.length + ' more example' + (more.length > 1 ? 's' : '')), ...more.map(quote))
      card.append(extra)
    }
  }
  const footer = node('div', 'card-foot')
  footer.append(node('p', '', skill.next), action('Practice ' + skill.name.toLowerCase() + ' →', () => train(skill), 'link'))
  card.append(footer)
  return card
}
function replayCard(m) {
  const card = node('article', 'panel')
  card.append(cardHead(m.title, m.kind), quote(m.signal))
  if (m.resolved && m.follow) card.append(quote(m.follow))
  if (m.actual) card.append(quote(m.actual))
  if (!m.resolved && m.follow) card.append(quote(m.follow))
  card.append(node('p', '', m.note))
  if (m.kind === 'practice') {
    const suggestion = node('div', 'suggestion')
    suggestion.append(node('strong', '', 'A possible reply'), node('p', '', m.suggestion))
    card.append(suggestion)
  }
  card.append(action('Hide this match', () => {
    excluded.add(m.id)
    render()
    say('Replay match hidden. Direct phrase matches still count.')
  }, 'link'))
  return card
}
function renderReplay() {
  $('count').textContent = result.moments.length
  const intro = node('p', 'note', 'Select a quote to read it in context. Consecutive agent messages count as one run. Later events do not prove cause.')
  const area = $('replay')
  area.replaceChildren(intro)
  if (excluded.size) area.append(action('Restore hidden matches (' + excluded.size + ')', () => {
    excluded.clear()
    render()
  }, 'link'))
  if (!result.moments.length) area.append(node('p', 'panel', 'No visible matches for repeated problems, added scope or open checks. The skill profile and practice exercises are still available.'))
  let cursor = 0
  function more() {
    const page = result.moments.slice(cursor, cursor + 12)
    area.append(...page.map(replayCard))
    cursor += page.length
    if (cursor < result.moments.length) {
      const button = action('Show more decisions', () => { button.remove(); more() })
      area.append(button)
    }
  }
  more()
}
function renderPractice() {
  const el = $('practice')
  const picker = node('select')
  picker.id = 'exercise'
  for (const s of result.profile) picker.add(new Option(s.name, s.key, false, s.key === focus.key))
  picker.onchange = () => {
    focus = result.profile.find(s => s.key === picker.value)
    renderPractice()
    $('exercise').focus()
  }
  const label = node('label', 'kicker', 'Choose a skill')
  label.htmlFor = picker.id
  const d = drills[focus.key]
  const card = node('div', 'panel drill')
  const feedback = node('div')
  feedback.setAttribute('role', 'status')
  card.append(node('div', 'kicker', 'Practice scenario · fictional'), node('h2', '', 'What would you do?'), node('p', '', d.situation))
  for (const [i, [choice, reason]] of d.choices.entries()) {
    const button = action(choice, () => {
      for (const b of card.querySelectorAll('.choice')) b.setAttribute('aria-pressed', String(b === button))
      feedback.className = 'feedback' + (i === d.best ? ' best' : '')
      feedback.textContent = (i === d.best ? 'Good call. ' : 'Consider the trade-off. ') + reason
    }, 'choice')
    button.setAttribute('aria-pressed', 'false')
    card.append(button)
  }
  card.append(feedback)
  const experiment = node('div', 'panel')
  experiment.append(node('h2', '', 'Next project · ' + focus.name), node('p', '', focus.experiment),
    node('p', 'suggestion', focus.prompt), action('Copy kickoff instruction', async () => {
      try { await navigator.clipboard.writeText(focus.prompt); say('Instruction copied') }
      catch { textBox('Kickoff instruction', focus.prompt) }
    }, 'link'))
  const next = node('div', 'panel no-print')
  next.append(node('h3', '', 'Practice with a decision from your project'),
    node('p', '', 'For a personalized exercise, copy a prompt into the original project chat. Your assistant will ask for a new reply before showing the original one.'),
    action('View rehearsal prompt', () => textBox('Rehearsal prompt', prompts.rehearse), 'link'))
  el.replaceChildren(label, picker, card, experiment, next)
}
function panel(id) {
  for (const button of document.querySelectorAll('nav button')) {
    const visible = button.dataset.panel === id
    $(button.dataset.panel).hidden = !visible
    button.setAttribute('aria-pressed', String(visible))
  }
}
function train(skill) {
  focus = skill
  renderPractice()
  panel('practice')
  $('exercise').focus({ preventScroll: true })
  document.querySelector('nav').scrollIntoView()
}
function render() {
  result = review(current, excluded)
  focus = result.focus
  $('coverage').textContent = (sampleMode ? 'Fictional example' : 'Offline review') + ' · ' + result.count + ' messages · ' + result.human + ' from you'
  $('report-title').textContent = sampleMode ? 'The invoice export' : 'Project review'
  $('summary-title').textContent = (result.priority ? 'Worth a closer look' : 'Suggested practice') + ' · ' + result.focus.name
  $('takeaway').textContent = takeaway(result)
  $('limitations').textContent = 'English phrase matches, not a grade. Select any excerpt to see nearby turns. A missing match tells you little.' +
    (result.masked ? ' Some sensitive strings were masked. Check for others.' : '') +
    (result.skipped ? ' Unreadable or empty chats skipped during import: ' + result.skipped + '.' : '')
  $('profile').replaceChildren(...result.profile.map(skillPanel))
  renderReplay()
  renderPractice()
}
function clearInput() {
  generation++
  choices = undefined
  $('source').value = ''
  $('file').value = ''
  $('conversation').replaceChildren()
  $('paste').hidden = false
  $('choose').hidden = true
  $('chosen-info').textContent = ''
  $('error').textContent = ''
  $('analyse').disabled = false
}
function reset() {
  current = result = focus = undefined
  excluded.clear()
  clearInput()
  for (const id of ['profile', 'replay', 'practice', 'content']) $(id).replaceChildren()
  $('report').hidden = $('reset').hidden = true
  $('start').hidden = false
  $('start-title').focus()
}
function openReview(chat, demo = false) {
  current = checkConversation(chat)
  sampleMode = demo
  excluded.clear()
  render()
  clearInput()
  $('start').hidden = true
  $('report').hidden = $('reset').hidden = false
  panel('profile')
  $('report-title').focus()
}
function choose(chats, fromFile = false) {
  if (chats.length === 1 && !fromFile) {
    openReview(chats[0])
    return
  }
  clearInput()
  choices = chats
  $('paste').hidden = true
  $('choose').hidden = false
  if (chats.length > 1) $('conversation').add(new Option('Choose one of ' + chats.length + ' chats…', ''))
  chats.forEach((chat, i) => $('conversation').add(new Option((i + 1) + '. ' + chat.title + ' · ' + chat.turns.length + ' messages', String(i))))
  $('chosen-info').textContent = 'Only the selected chat will appear in the report.' + (chats[0].skipped ? ' Empty or unreadable chats skipped: ' + chats[0].skipped + '.' : '')
  $('conversation').focus()
}
async function loadFile(file) {
  if (!file) return
  clearInput()
  const job = generation
  $('analyse').disabled = true
  try {
    if (file.size > maxBytes) throw Error('Use a file under 64 MiB. Extract one project or a shorter exchange.')
    const data = await file.text()
    if (job === generation) choose(parseTranscript(data), true)
  } catch (e) {
    if (job === generation) $('error').textContent = e.message
  } finally {
    if (job === generation) $('analyse').disabled = false
  }
}
if (location.protocol === 'file:') {
  $('online').hidden = true
  $('start').hidden = false
  $('source').value = ''
  $('demo').onclick = () => openReview(parseTranscript(sample)[0], true)
  $('reset').onclick = reset
  $('cancel-import').onclick = clearInput
  $('pick').onclick = () => $('file').click()
  $('file').onchange = () => loadFile($('file').files[0])
  const input = document.querySelector('.input')
  for (const event of ['dragover', 'dragleave', 'drop']) input.addEventListener(event, e => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    input.classList.toggle('drag', event === 'dragover')
    if (event === 'drop') loadFile(e.dataTransfer.files[0])
  })
  $('analyse').onclick = () => {
    try {
      $('error').textContent = ''
      if (!choices) choose(parseTranscript($('source').value))
      else if (!$('conversation').value) throw Error('Pick one conversation from the list.')
      else openReview(choices[Number($('conversation').value)])
    } catch (e) { $('error').textContent = e.message }
  }
  $('formats').onclick = () => modal('Supported files',
    node('p', '', 'Use plain UTF-8 text under 64 MiB. Unzip archives first. Choose one project or session at a time.'),
    node('pre', '', 'User: The export must match the table.\nAssistant: The same error again.\nUser: Compare the inputs before retrying.'),
    node('p', '', 'Text and Markdown need a role and colon at the start of each message. You, Human, AI, ChatGPT, Codex and Claude also work. Put code inside fenced blocks.'),
    node('p', '', 'JSON support includes role/content arrays, ChatGPT-style conversations.json with an active branch, and chat_messages exports. JSONL supports common Codex and Claude Code message records. Formats vary. If something is missing, paste labeled text.'),
    node('p', '', 'Only readable message text is imported. Check the roles and order in View chat. Tool records, alternate branches and images are outside the review.'))
  $('train').onclick = () => train(result.focus)
  $('chat').onclick = () => viewChat('T1')
  $('export').onclick = exportOptions
  for (const b of document.querySelectorAll('nav button')) b.onclick = () => panel(b.dataset.panel)
  window.addEventListener('pagehide', reset)
}
