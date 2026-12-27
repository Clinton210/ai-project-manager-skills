const el = id => document.getElementById(id)
const pages = [
  ['Steering', 'One retry too many?', 'I tried two date formatters and both gave the same error.', 'Yeah, try again.', 'Try this instead', '“Pause the formatter changes. Are the row IDs already out of order before formatting?”'],
  ['Scope', 'Keeping the fix small', "While I'm here, I could rebuild the whole toolbar.", 'Skip the toolbar. Keep this change to the export.', 'A good call', 'You kept the tested feature small and left room for a check that mattered to the user.'],
  ['Verification', 'Testing the empty case', "I haven't checked an empty result in the browser.", 'Before we ship, verify the empty result in the browser and check that clearing the filter brings the rows back.', 'A good call', 'You asked about both the edge case and recovery. The agent then reported both browser checks.']
]
let page = 0
function showPage(change) {
  const stage = document.querySelector('.stage')
  stage.style.minHeight = stage.offsetHeight + 'px'
  page = (page + change + pages.length) % pages.length
  const [category, title, ai, you, lesson, body] = pages[page]
  el('category').textContent = category
  el('example-title').textContent = title
  el('ai').textContent = '“' + ai + '”'
  el('you').textContent = '“' + you + '”'
  el('lesson').textContent = lesson
  el('lesson-text').textContent = body
  el('page').textContent = (page + 1) + ' / ' + pages.length
}
document.querySelector('.prev').onclick = () => showPage(-1)
document.querySelector('.next').onclick = () => showPage(1)
window.addEventListener('resize', () => document.querySelector('.stage').style.minHeight = '')

let active, toastTimer
const reader = el('reader')
function readPrompt(key) {
  active = key
  el('prompt-body').textContent = prompts[key]
  el('prompt-body').scrollTop = 0
  if (!reader.open) reader.showModal()
}
function notice(message) {
  clearTimeout(toastTimer)
  el('status').textContent = message
  toastTimer = setTimeout(() => { el('status').textContent = '' }, 3500)
}
async function copyPrompt(key) {
  try {
    await navigator.clipboard.writeText(prompts[key])
    reader.close()
    notice('Copied. Paste into your AI chat.')
  } catch {
    readPrompt(key)
    const range = document.createRange()
    range.selectNodeContents(el('prompt-body'))
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    el('copy-open').textContent = 'Press Ctrl/Cmd + C'
  }
}
for (const button of document.querySelectorAll('[data-copy]')) button.onclick = () => copyPrompt(button.dataset.copy)
for (const button of document.querySelectorAll('[data-read]')) button.onclick = () => readPrompt(button.dataset.read)
el('close').onclick = () => reader.close()
el('copy-open').onclick = () => copyPrompt(active)
el('save').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([prompts[active]], { type: 'text/markdown;charset=utf-8' }))
  a.download = active + '.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
