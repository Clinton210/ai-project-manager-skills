import { checkConversation } from './transcript.mjs'
import { skills } from './skills.mjs'

// Match only small spans of prose. Keep source offsets so quotes remain traceable.
function prose(text) {
  const lines = text.split('\n')
  let fence, start = 0
  const segments = []
  for (const line of lines) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker) {
      if (!fence) fence = marker
      else if (marker.startsWith(fence)) fence = null
    } else if (!fence && !/^\s*(?:>|#{1,5} |(?:user|assistant|agent|system|tool):)/i.test(line)) {
      const visible = line.replace(/`[^`\n]*`|"[^"\n]*"|“[^”\n]*”/g, item => ' '.repeat(item.length))
      if (visible.trim()) segments.push({ start, visible: visible.replace(/[’]/g, "'") })
    }
    start += line.length + 1
  }
  return segments
}

function hit(turn, pattern, after = -1) {
  for (const part of turn.segments) {
    if (part.start + part.visible.length <= after) continue
    const offset = Math.max(0, after - part.start)
    const match = pattern.exec(part.visible.slice(offset))
    if (match) return part.start + offset + match.index
  }
  return -1
}

function excerpt(turn, at = 0) {
  const lineStart = turn.text.lastIndexOf('\n', at - 1) + 1
  const lineEnd = turn.text.indexOf('\n', at)
  const end = lineEnd === -1 ? turn.text.length : lineEnd
  let start = Math.max(lineStart, Math.min(at - 65, end - 215))
  if (start > lineStart) {
    const nextWord = turn.text.slice(start, at).search(/\s/)
    if (nextWord >= 0) start += nextWord + 1
  }
  const stop = Math.min(end, start + 215)
  const quote = turn.text.slice(start, stop).trim()
  return { id: turn.id, role: turn.role, quote, before: start > 0, after: stop < turn.text.length }
}

const triggers = {
  steer: /\b(?:same (?:error|failure|issue|bug|problem|result|exception|timeout)|still (?:fail\w*|broken|stuck|getting|seeing|not working|doesn't work|does not work|won't|can't|cannot|times? out|crash\w*)|(?:failed|fails?|broke|timed out|didn't work) again|(?:tried|attempted) (?:this )?(?:twice|three times|multiple times|several times)|(?:running|going) in circles|no (?:luck|progress) (?:after|with)|(?:i'm|i am|we're|we are) (?:blocked|stuck)|out of ideas|nothing (?:has )?worked)\b/i,
  scope: /\b(?:while (?:i'm|we're|i am|we are) (?:in |at )?(?:here|it)|(?:i (?:can|could|will|might)|i'll|should (?:i|we)|let's|we (?:can|could|should)) also (?:add|move|rewrite|migrate|refactor|redesign|replace|change|build|update|upgrade|rebuild|clean|implement|switch|fix)|(?:rewrite|refactor|replace|rebuild|redesign) the (?:whole|entire)|beyond (?:the )?(?:original )?scope)\b/i,
  verify: /\b(?:(?:i |we )?(?:didn't|haven't|couldn't|can't|cannot|did not|could not|unable to|wasn't able to|have not) (?:yet )?(?:run (?:the |all |any )?(?:test|suite|build|check)|verif|test|check|confirm)|(?:tests?|checks?|verification) (?:were |was |have |are )?(?:not (?:been )?(?:run|tested|verified)|skipped|untested|pending)|(?:not yet |remains? |is |still )untested|skipped (?:the )?(?:tests?|checks?)|should work (?:now|but)|no tests? (?:run|were run))/i
}
const response = {
  steer: /\b(?:stop\b|pause|don't (?:try|retry|continue)|do not (?:try|retry|continue)|compare|isolate|instead|why (?:is|did|does|are)|what (?:else|if|new|is causing)|check (?:the|whether|if)|switch to|try .{1,30} instead|show .{0,25}(?:logs?|evidence|diff|error)|look at|rule out)\b/i,
  scope: /\b(?:no\b(?! (?:problem|worries|issue|objection))|not now|skip|defer|leave|don't|do not|only|focus on|stick (?:to|with)|wait|why|necessary|later|separate|follow.up|is (?:that|this) required)\b/i,
  verify: /\b(?:test|verify|validate|run|check|reproduce|prove|screenshot|evidence|show me|hold off|before (?:we )?(?:ship|merge)|what (?:was|is) (?:tested|untested))\b/i
}
const consent = /^(?:(?:ok(?:ay)?|sure|yes|yeah|yep|please|thanks|fine|great|sounds good|go ahead|keep (?:going|trying)|go on|continue|proceed|do (?:it|that)|(?:try|run|do)(?: it)? (?:again|one more time)|retry(?: it)?|try (?:another|one more)|let's do it|carry on|go for it)[\s,.!?-]*)+$/i
const signoff = /^(?:(?:ok(?:ay)?|sure|yes|yeah|yep|please|thanks|great|looks good|fine|sounds good|ship (?:it|this)|merge (?:it|this)|go ahead|deploy (?:it|this)|good enough|we're done|that's fine|done)[\s,.!?-]*)+$/i
const accepted = /\b(?:ship|merge|deploy|good enough|we're done|done|that's fine)\b/i
const recovery = /\b(?:(?:i |we )?(?:fixed|resolved|solved) (?:it|this|the)|(?:is |it's |now )(?:now )?(?:fixed|resolved)\b|(?:tests?|suite|build|it|check) (?:is |are )?(?:now |finally )?(?:pass(?:es|ed|ing)?|works?|green)|(?:now|finally) (?:passes|works)|all \d+ tests? passed|found (?:the )?(?:root cause|cause|fix)|issue is gone)\b/i
const newTest = /\b(?:i'll|i will|let me|i'm going to|next (?:i'll|i will)|i plan to) (?:first )?(?:compare|inspect|isolate|measure|trace|reproduce|test whether|check whether|verify|check the logs|rule out)\b/i
const scopedOut = /\b(?:out of scope|(?:will|i'll|let's) (?:skip|defer|leave|avoid)|(?:i )?won't (?:change|touch|do|add)|no need to)\b/i
const gapClosed = /\b(?:i (?:then |now )?(?:ran|verified|tested|checked)|(?:tests?|suite) (?:now )?pass(?:ed|es)?|verified (?:it|the|that))\b/i

const signalLabels = {
  steer: ['Possible loop', 'You changed the question', 'A retry worth revisiting', 'The agent reported progress', 'The agent proposed a new check'],
  scope: ['Potential extra work', 'You questioned the scope', 'A quick yes to more work', 'The agent set a boundary'],
  verify: ['Open check', 'You asked for a check', 'A possible early sign-off', 'The agent reported a later check']
}

const decisionText = {
  steer: 'Pause the retries. What is still an assumption? Test it with the smallest comparison you can. If the result is unchanged, stop and show me the evidence.',
  scope: 'Does this extra work block our original goal? Show me the failing case if it does. Otherwise, leave it for a follow-up.',
  verify: 'Reproduce the original case and show me expected versus actual behavior. If you cannot check it, stop before shipping and tell me what remains uncertain.'
}

function groupsOf(turns) {
  const groups = []
  for (const turn of turns) {
    if (groups.at(-1)?.[0].role === turn.role) groups.at(-1).push(turn)
    else groups.push([turn])
  }
  return groups
}

function firstEvidence(group, pattern) {
  for (const turn of group ?? []) {
    const index = hit(turn, pattern)
    if (index >= 0) return excerpt(turn, index)
  }
}

function detectMoments(groups) {
  const moments = []
  for (let i = 0; i < groups.length; i++) {
    const run = groups[i]
    if (run[0].role !== 'assistant') continue
    const replies = groups[i + 1]
    const result = groups[i + 2]
    for (const key of Object.keys(triggers)) {
      const signal = firstEvidence(run, triggers[key])
      if (!signal) continue
      const from = run.findIndex(t => t.id === signal.id)
      const later = pattern => run.slice(from).some((turn, j) => hit(turn, pattern, j ? 0 : hit(turn, triggers[key]) + 1) >= 0)
      const resolution = { steer: recovery, scope: scopedOut, verify: gapClosed }[key]
      const resolved = later(resolution)
      const plan = key === 'steer' && later(newTest)
      const skill = skills.find(s => s.key === key)
      const match = firstEvidence(replies, response[key]) ?? firstEvidence(replies, skill.positive) ??
        (skill.extra && firstEvidence(replies, skill.extra))
      const actual = replies ? (match ?? excerpt(replies[0])) : null
      const short = replies?.length === 1 && replies[0].text.length <= 100 ? replies[0].text.trim().replace(/’/g, "'") : ''
      const skip = key === 'verify' && firstEvidence(replies, skill.risk)
      const risky = key === 'verify' ? (accepted.test(short) && (skip || signoff.test(short))) : consent.test(short)
      const labels = signalLabels[key]
      let kind = 'neutral', title = labels[0], note = 'Read the reply in context. The wording alone does not establish how you handled the decision.'
      if (resolved) {
        title = labels[3]
        note = 'The same run contains a later update. Check whether it addressed the concern before you had a chance to respond.'
      } else if (!replies) {
        note = 'No later reply from you is visible. There is no basis to call this a missed intervention.'
      } else if (match && !skip && !(key === 'verify' && risky)) {
        kind = 'strength'
        title = labels[1]
        note = skill.strength
      } else if (plan) {
        title = labels[4]
        note = 'The agent proposed a different investigation. Letting it proceed may have been a good choice.'
      } else if (risky) {
        kind = 'practice'
        title = labels[2]
        note = skill.caution
      }
      const follow = resolved ? firstEvidence(run.slice(from + 1), resolution) : result && excerpt(result[0])
      moments.push({ key, kind, title, note, signal, actual, follow, resolved,
        suggestion: decisionText[key], id: key + '-' + signal.id })
    }
  }
  return moments
}

export function review(chat, excluded = new Set()) {
  checkConversation(chat)
  const turns = chat.turns.map(t => ({ ...t, segments: prose(t.text) }))
  const groups = groupsOf(turns)
  const user = turns.filter(t => t.role === 'user')
  const moments = detectMoments(groups).filter(x => !excluded.has(x.id))
  const profile = skills.map(skill => {
    const wins = new Map(), checks = new Map()
    for (const moment of moments) {
      if (moment.key !== skill.key && !(skill.key === 'close' && moment.key === 'verify' && moment.kind === 'practice')) continue
      if (moment.kind === 'strength') wins.set(moment.actual.id, moment.actual)
      if (moment.kind === 'practice') checks.set(moment.actual.id, moment.actual)
    }
    for (const turn of user) {
      const negative = skill.risk && (skill.key !== 'goal' || (turn === user[0] && turns[0] === turn)) ? hit(turn, skill.risk) : -1
      let positive = hit(turn, skill.positive)
      if (positive < 0 && skill.extra) positive = hit(turn, skill.extra)
      if (negative >= 0) {
        wins.delete(turn.id)
        checks.set(turn.id, excerpt(turn, negative))
      }
      else if (positive >= 0 && !checks.has(turn.id)) wins.set(turn.id, excerpt(turn, positive))
    }
    const state = checks.size ? (wins.size ? 'mixed' : 'practice') : wins.size ? 'strength' : 'unknown'
    return { ...skill, state, wins: [...wins.values()], checks: [...checks.values()] }
  })
  const priority = moments.find(m => m.kind === 'practice')?.key ?? profile.find(s => s.checks.length)?.key
  const focus = profile.find(s => s.key === priority) ?? profile.find(s => s.state === 'unknown') ?? profile[0]
  const highlight = profile.filter(s => s.wins.length).sort((a, b) => b.wins.length - a.wins.length)[0]
  return { profile, moments, focus, highlight, priority, count: turns.length, human: user.length, masked: chat.masked,
    first: excerpt(user[0]), last: excerpt(turns.at(-1)), skipped: chat.skipped ?? 0 }
}

export const labels = { strength: 'Strength signal', practice: 'Review this', mixed: 'Mixed signals', unknown: 'Unclear', neutral: 'Context' }

export function takeaway(report, share = false) {
  const { highlight, focus, priority } = report
  const keep = highlight ? highlight.strength : 'No clear strength matched the local rules. Check the source before drawing conclusions.'
  const example = !share && highlight ? ' (' + highlight.wins[0].id + ')' : ''
  const why = !share && priority ? ' Revisit your reply at ' + focus.checks[0].id + '.' : ''
  return keep + example + why + ' ' + focus.next
}
