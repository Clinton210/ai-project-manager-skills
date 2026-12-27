#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs'
import { checkConversation, maxBytes, parseTranscript } from '../src/transcript.mjs'
import { review } from '../src/review.mjs'
import { markdown, reviewPacket } from '../src/report.mjs'

const help = `Usage: node scripts/review.mjs <file> [--chat N] [--list | --summary | --packet]

Read one local transcript and write a private Markdown report to stdout.
  --list      List imported chats by number and message count
  --chat N    Choose a conversation by its number, starting at 1
  --summary   Omit all source text from the report
  --packet    Include the FULL selected dialogue with the AI review prompt
  --help      Show this help

Treat reports, chat titles and packets as private. No network calls.`

function main(args) {
  if (args.includes('--help') || !args.length) return help
  const file = args.shift()
  let chosen, mode
  while (args.length) {
    const flag = args.shift()
    if (flag === '--chat' && !chosen) {
      chosen = Number(args.shift())
      if (!Number.isSafeInteger(chosen) || chosen < 1) throw Error('Choose a positive chat number.')
    } else if (['--summary', '--packet', '--list'].includes(flag) && !mode) mode = flag
    else throw Error('Unknown or conflicting flags. Use --help for usage.')
  }
  if (file.startsWith('--')) throw Error('Put the file path before the flags.')
  const info = statSync(file)
  if (!info.isFile() || info.size > maxBytes) throw Error('Choose a regular file under 64 MiB.')
  const chats = parseTranscript(readFileSync(file, 'utf8'))
  if (chats[0].skipped) console.error('Skipped unreadable or empty chats:', chats[0].skipped)
  if (mode === '--list') return chats.map((c, i) => (i + 1) + '. ' + c.turns.length + ' messages · ' + c.title.replace(/\s+/g, ' ')).join('\n')
  if (!chosen && chats.length > 1) throw Error('Multiple conversations. Use --list, then --chat N to choose one.')
  if (chosen > chats.length) throw Error('Chat number out of range. Use --list to see available chats.')
  const chat = checkConversation(chats[(chosen ?? 1) - 1])
  if (mode === '--packet') {
    console.error('Private export includes all imported messages in the selected conversation. Review before sharing.')
    return reviewPacket(readFileSync(new URL('../prompts/review.md', import.meta.url), 'utf8'), chat)
  }
  return markdown(review(chat), mode === '--summary')
}

try {
  process.stdout.write(main(process.argv.slice(2)).trimEnd() + '\n')
} catch (error) {
  console.error(error.code ? 'Could not read the local file. Check the path and permissions.' : error.message)
  process.exitCode = 1
}
