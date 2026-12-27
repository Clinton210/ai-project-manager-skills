# How the review works

The subject of a review is a **decision in one project**. A useful review answers three questions. What could you see at that point? What did you choose? What was observed afterward?

## Contextual review

The [review prompt](prompts/review.md) and [skill](skills/ai-project-manager-skills/SKILL.md) give the same instructions. The assistant reconstructs the goal and any approved changes, identifies high-impact decisions and supports the interpretation with short quotations. It should name reasonable alternatives and separate a proposed better reply from what actually happened.

| Observation | Reasonable interpretation | What would change it |
| --- | --- | --- |
| The agent reports three failures before the next user turn | There may have been one chance to steer | Evidence that the user approved each retry |
| The user says “go ahead” after another test is proposed | The new test may justify staying out of the way | Evidence that it repeats the same hypothesis |
| The agent suggests a rewrite | Scope is up for discussion | The rewrite may be required for the original acceptance check |
| The user accepts a single-browser demo | A sensible trade-off for an internal preview | A prior commitment to ship to multiple browsers |
| The agent reports that tests passed | Some verification is claimed | Actual results, missing cases or independent acceptance |

Look for counterexamples. Judge a prototype against its actual stakes. An expert can give a short instruction and a good manager can let an agent recover without interrupting. Interventions consume attention too. The review does not estimate hours saved, compare people, infer personality or infer deployment from “done.”

A good citation has a speaker, turn and contiguous excerpt. Check it against the original before you rely on it. Assistants can misquote, skip context and infer causation from message order. If a claim is questionable, ask which earlier message supports it and what evidence would reverse the interpretation.

## Local review

The offline tool and CLI do **no model inference**. Their findings are prompts for reflection. The [rules](src/skills.mjs) and [decision logic](src/review.mjs) are public.

1. Import readable dialogue, apply limited masking and number messages in sequence. Ignore fenced code and several forms of quoted text when matching phrases.
2. Look for direct user language about acceptance, boundaries, delegation, diagnostics, checking and closure. For example, “check with me before changing the API” can support a delegation finding. A bare “make it better” as the first request can flag an open-ended brief.
3. Group consecutive messages from each speaker. In each agent run, keep the first match per category for possible repeated trouble, scope expansion or a verification gap. Look for a later recovery or proposed investigation before interpreting a short reply. No subsequent reply means no missed-opportunity finding.
4. Compare the next user response with the signal. Clear requests for a check, diagnostic comparison or boundary can count as positive evidence. A brief approval of another retry or a sign-off after an open check can warrant review. Show the next observable message if present. The sequence cannot establish why a result changed.
5. Separate strength signals, review flags, mixed signals and unclear areas. A repeated word earns no points. There is no overall score or ranking. A skill can have both kinds of evidence in a single project.
6. For practice, suggest the first replay flag, then a direct flag, then an unclear skill. If all six have positive signals, default to defining success. You can practice any skill. A suggestion by itself is never a finding of weakness.

The profile shows a sample of the matching messages. The Markdown report includes up to two examples per type per skill. The replay can be longer. Hide a false replay match to remove its contribution to the profile. Independent phrase matches may remain. Resetting the page discards those choices.

## Known limits

Short responses, idioms, negation, sarcasm and technical jargon can fool the rules. They can miss a long detour with no explicit failure phrases. They do not track real time, inspect code, prove test results, understand all language variants or know when a person was at their keyboard. The local rules work best on English text. A quiet or sparse report is a reason to consult the source, never a negative grade.

For an example of context that phrase matching misses, read [the second case](examples/preview-report.md). For reports across several projects, use the [comparison prompt](prompts/compare.md) and look for independent examples of the same behavior.
