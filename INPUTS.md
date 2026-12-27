# Reviewing a transcript

If the project is still visible to your assistant, [paste the review prompt](prompts/review.md) there. For local files, the browser and command line use the same [importer](src/transcript.mjs). Neither discovers histories automatically.

## The small, reliable format

Use UTF-8 text. Put each speaker at the beginning of a new line with a colon. A message can span several lines. Place source code in fenced blocks, especially if it contains role labels.

```text
User: The report must work offline for the design review.
Assistant: I can also add live updates.
User: Does that help the offline demo? If not, leave it out.
Assistant: The preview works locally with ten rows.
User: That's enough for the meeting. No deployment.
```

Supported labels include `User:`, `You:`, `You said:`, `Human:`, `Assistant:`, `ChatGPT said:`, `AI:`, `Agent:`, `Codex:` and `Claude:`. Dialogue labels in pasted quotes can confuse the parser. Check **View chat** before trusting a report.

## Common file shapes

| Input | How the importer reads it |
| --- | --- |
| Text or Markdown | Labeled messages in file order. Blank lines continue a message. |
| JSON array or `messages` | User and assistant rows with text in `content`, text parts or `text`. |
| ChatGPT-style `conversations.json` | Pick one conversation. Follow `current_node` through its parents. An unambiguous single branch also works. Ambiguous or broken branches are skipped. |
| Claude-style `chat_messages` | User or human and assistant records with readable message text. |
| Codex JSONL | One session per file. Prefer `event_msg` user and agent messages when both exist. Otherwise use `response_item` messages where available. |
| Claude Code JSONL | One session in file order. Read user and assistant text blocks and skip marked side chains, tool calls and tool results. |

These are supported **shapes**, not guarantees about every product version. The importer does not unpack archives. Extract the relevant file first. It skips many kinds of metadata, images and tools. A pasted log can still appear as dialogue. Branches, edited messages, compaction summaries, injected project instructions and missing updates can change the interpretation. The numbered turns refer to imported dialogue after filtering.

A minimal JSON file looks like this.

```json
[
  {"role": "user", "content": "Users can download only the visible rows."},
  {"role": "assistant", "content": "The ordering test still fails."},
  {"role": "user", "content": "Show the row IDs before and after sorting."}
]
```

## Large or incomplete projects

- The importer accepts up to 64 MiB and reviews up to 20,000 messages in one selected conversation. Processing a large archive can take time and memory. A small extract is preferable.
- If the file contains several conversations, select one. Keep separate sessions separate. For a project spread over sessions, make a short chronological extract with explicit session breaks or ask your assistant to synthesize the individual reviews with the shared goal in mind.
- Include the initial requirement, the first visible problem, your real reply, the next result and the handoff. If you omit material, tell the assistant where the gaps are. Do not label an edited paraphrase as a direct quote.
- For an AI review of a long project, review bounded sections separately. Preserve original IDs and give each section a different prefix. Ask for a final synthesis that discounts duplicate events. A section boundary does not mean you had a chance to reply.
- Keep exports outside the repository. An archive may contain unrelated personal material. Avoid transferring the whole archive to a third-party assistant. Masking cannot find every secret.
