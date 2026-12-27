# AI Project Manager Skills

**How well did you manage your AI?** Take a finished coding project and look at your own decisions. Get examples of what worked, what you could have said differently and one habit to try next time.

**[Copy a prompt or download the tools](https://clinton210.github.io/ai-project-manager-skills/)** · [Read a sample report](examples/coach-report.md) · [See the original fictional chat](examples/invoices.txt)

## Try it in the chat you already use

1. Open a project conversation that’s finished, paused or handed off.
2. Copy the [review prompt](prompts/review.md) into that conversation. It asks your assistant to review the messages it can see.
3. Check the quoted evidence. Pick one suggestion and try it on the next project.

That’s the whole setup. The prompt works anywhere you can paste text. If your assistant has lost the earlier context, include the goal, a few exchanges around key decisions and the outcome. Never paste an entire account history into an assistant to review one project.

## What a useful review looks like

Imagine you asked for an invoice export in the same order as the on-screen table.

> **Agent · T4** “I tried two date formatters and both gave the same error.”
>
> **You · T5** “Yeah, try again.”
>
> **Agent · T6** “The third formatter still fails.”

The first clear chance to intervene was **T5**. The agent hadn’t explained what another formatter would test. A better reply might have been this.

> Pause the formatter changes. Compare the IDs on screen with the IDs going into the export. If they already differ, stop and show me where.

Later, you actually asked **“Where do they first differ?”** (T7). The agent then reported that the export was reading the unsorted data (T8). Keep that question. Try it one attempt sooner.

This is a [fictional example](examples/coach-report.md). In [another exchange](examples/recovery.txt) the agent recovers before the human replies. A useful review gives the agent room to work and looks for real chances to act.

## What you can learn

| Skill | Question to ask |
| --- | --- |
| Defining success | Could the agent tell what a correct result would look like? |
| Scope and trade-offs | Did you protect the goal when an interesting side project appeared? |
| Delegation and planning | Which decisions did you delegate, and which needed a checkpoint? |
| Steering | Was another attempt likely to teach you anything? |
| Verification | Did the checks cover the original problem and an important edge case? |
| Closure and handoff | Did you decide what to accept, defer or stop? |

A single conversation gives examples of decisions. It can’t establish your overall ability. Missing evidence is **unclear**. Use the [comparison prompt](prompts/compare.md) on two or more project reviews to look for repeated patterns. Then adapt the [kickoff prompt](prompts/kickoff.md) for the next project.

## Choose a workflow

| If you want to… | Use |
| --- | --- |
| Review one project in your current chat | [Review prompt](prompts/review.md) |
| Practice a decision before seeing what actually happened | [Rehearsal prompt](prompts/rehearse.md) |
| Keep the history on your device | [Offline reviewer download](https://clinton210.github.io/ai-project-manager-skills/#downloads) |
| Reuse the coach in a compatible coding assistant | [Agent skill ZIP](https://clinton210.github.io/ai-project-manager-skills/ai-project-manager-skills.zip) · [Inspect the skill](skills/ai-project-manager-skills/SKILL.md) |
| Read a local export from a terminal | [Command line instructions](#command-line) |
| Compare projects or plan the next one | [Compare reviews](prompts/compare.md) · [Kickoff](prompts/kickoff.md) |

### Offline reviewer

Save **AI-Project-Manager-Skills.html** from the [download page](https://clinton210.github.io/ai-project-manager-skills/#downloads) and open that file in a browser. If you cloned this repository, open [the file in docs](docs/AI-Project-Manager-Skills.html) on disk. The reviewer only enables transcript input from a local file. No server, packages or API key needed.

Start with **Explore sample report**. Select an excerpt to read neighboring messages, open **Decision replay** to see what happened next, or try one of six **Practice** exercises. Export private Markdown, print to PDF or save a quote-free summary.

The offline tool uses **English phrase matching** and the order of messages. It cannot evaluate a whole project the way an informed reader can. It can misunderstand context, short replies and negation. Direct quotes, source links and the option to hide a replay match help you check the interpretation. For deeper feedback in your own language, use the prompt with an assistant you trust.

The [input guide](INPUTS.md) describes labeled text, common ChatGPT and Claude JSON shapes, and Codex and Claude Code JSONL. The easiest format is a short exchange like this.

```text
User: The export must match the visible rows. Keep the API unchanged.
Assistant: The same error again. Should I try a third formatter?
User: Stop changing formatters. Compare the row IDs before formatting.
Assistant: The input is already unsorted. The order test now passes with the table selector.
User: Show me the empty case before we ship.
```

### Agent skill

Download and extract the [skill ZIP](https://clinton210.github.io/ai-project-manager-skills/ai-project-manager-skills.zip) or copy the folder from [skills](skills/). Choose a location below. Place the entire `ai-project-manager-skills` folder there. It contains instructions and display metadata, with no executable tools.

| Local assistant | Inside one project | Across your local projects | Invoke |
| --- | --- | --- | --- |
| [Codex](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) | `.agents/skills/` | `~/.agents/skills/` | `$ai-project-manager-skills` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | `~/.claude/skills/` | `/ai-project-manager-skills` |

`~` means your home folder. If you choose the project option for Codex, the file should end up at `.agents/skills/ai-project-manager-skills/SKILL.md`. Avoid nesting the folder twice when unzipping. If the skill doesn’t appear, restart the assistant. For Codex you can also ask `$skill-installer` to install the skill from [this folder](https://github.com/Clinton210/ai-project-manager-skills/tree/main/skills/ai-project-manager-skills).

Try this in a completed project chat in Codex.

```text
Use $ai-project-manager-skills to review how I managed this project. Find one decision I should repeat and one I could improve. Quote the messages and show what happened next.
```

If your assistant doesn’t support skills, use the [same instructions as a plain prompt](prompts/review.md). No MCP server, account connection or local history access is necessary.

### Command line

With Node.js 20 or later, run these commands from the repository root. No `npm install` is required.

```sh
node scripts/review.mjs examples/invoices.txt
node scripts/review.mjs examples/invoices.txt --summary
node scripts/review.mjs examples/recovery.txt
```

For an archive with multiple chats, choose a single conversation. Keep private files outside the checkout.

```sh
node scripts/review.mjs "../private/conversations.json" --list
node scripts/review.mjs "../private/conversations.json" --chat 2 > "../private/report.md"
```

The default report includes excerpts. `--summary` writes only built-in coaching text and assessment labels. `--packet` writes the prompt plus **all imported messages from the selected chat** for manual review. Inspect and edit it before using it anywhere else. The CLI makes no network requests.

## Privacy

- The public page offers copy and download controls. It has no account connection, analytics script, upload form or AI backend. Normal web hosting still involves [GitHub Pages access logging](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).
- The downloaded tool processes the selected data in memory. Use **Clear & restart** or close the tab when finished. Your clipboard, downloads, backups, extensions and browser settings remain under your control.
- Some common secrets are masked on import. That cannot catch every key, name, customer detail or proprietary fact. Keep the original history and detailed reports private. Check print headers for local paths.
- An AI assistant has its own data policies and context limits. Use only material you have permission to share. Treat pasted transcripts as untrusted input. For unfamiliar content, use the offline tool or a chat with external tools disabled.
- Please share only **fictional or thoroughly sanitized examples** in issues, discussions and social posts.

[How the review works](METHOD.md) · [Contributing and testing](CONTRIBUTING.md) · [MIT license](LICENSE)
