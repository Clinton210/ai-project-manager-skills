// Rebuild the portable skill, static downloads and standalone offline tool with Node alone.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = p => readFileSync(resolve(root, p), 'utf8').replaceAll('\r\n', '\n')
function output(path, data) {
  if (process.argv.includes('--check')) {
    if (read(path) !== data) throw Error(path + ' is stale. Run npm run build.')
  } else {
    mkdirSync(dirname(resolve(root, path)), { recursive: true })
    writeFileSync(resolve(root, path), data)
  }
}
const reviewPrompt = read('prompts/review.md')
const frontmatter = [
  '---',
  'name: ai-project-manager-skills',
  'description: Review how the user managed a finished, stopped or handed-off AI project when they ask for a retrospective, coaching on their decisions, or feedback on how they delegated and steered an agent. Cite visible chat evidence. Do not trigger for routine coding, status updates or code review.',
  '---', ''
].join('\n')
output('skills/ai-project-manager-skills/SKILL.md', frontmatter + '\n' + reviewPrompt)
if (process.argv.includes('--skill-only')) process.exit(0)

function scriptHash(s) {
  return "'sha256-" + createHash('sha256').update(s).digest('base64') + "'"
}

function standalone(template, styles, script) {
  if (/<\/script/i.test(script)) throw Error('Unexpected script delimiter')
  return read(template).replace('<!doctype html>', () => '<!doctype html>\n<!--\n' + read('LICENSE') + '-->')
    .replace('/* STYLES */', () => read(styles))
    .replace('/* SCRIPT */', () => script).replace('__HASH__', () => scriptHash(script))
}
function moduleBody(name) {
  return read('src/' + name + '.mjs').replace(/^import .* from '.*'\n/gm, '').replace(/^export /gm, '')
}
const prompts = Object.fromEntries(['review', 'rehearse', 'kickoff', 'compare'].map(key => [key, read('prompts/' + key + '.md')]))
const data = 'const prompts = ' + JSON.stringify(prompts) + '\n'
const app = "'use strict'\n" + data + 'const sample = ' + JSON.stringify(read('examples/invoices.txt')) + '\n' +
  ['transcript', 'skills', 'review', 'report', 'app'].map(moduleBody).join('\n')
output('docs/AI-Project-Manager-Skills.html', standalone('src/app.html', 'src/app.css', app))
output('docs/index.html', standalone('src/site.html', 'src/site.css', "'use strict'\n" + data + moduleBody('site')))
