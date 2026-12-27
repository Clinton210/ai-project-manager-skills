# Invoice export · A worked coaching example

*Fictional project, 13 messages. This is an example of a contextual review using the [review prompt](../prompts/review.md). The [source conversation](invoices.txt) has one message per line. The offline tool gives a simpler rule-based report.*

**Keep asking where the data first goes wrong. Ask one attempt sooner.** You turned a debate about formatters into a comparison of row IDs. The best time for that comparison was when the second formatter failed. You also defended scope twice and checked the result yourself.

The agent reported passing tests and a Chrome check. You accepted the file at T13 and left other browsers for follow-up. There is no release record here, so deployment is unknown.

## Skill profile

| Area | Reading | Evidence and next move |
| --- | --- | --- |
| Defining success | Strength | “in the order I see on screen” (you, T1) gave the agent a reference result. Keep that concrete comparison. |
| Scope and trade-offs | Strength | You declined server filtering at T3 and the toolbar at T9. Keep separate improvements on a follow-up list. |
| Delegation | Strength | “Check with me before changing the API” (you, T3) set a clear decision boundary. Try one for repeated failure too. |
| Steering | Mixed | You allowed a third guess at T5, then asked for evidence at T7. Ask what would change after another try. |
| Verification | Strength | You requested a comma case at T9, checked the empty state at T11 and compared the file yourself at T13. Keep a small set of contrasting examples. |
| Closure | Strength | You accepted the result and explicitly deferred other browsers at T13. Give that follow-up an owner if needed. |

## Replay 1 · The third formatter

**Clue.** The goal was matching the screen. At T4 the agent said “I tried two date formatters and both gave the same error.” That was the first visible decision about a retry. We cannot tell if you could intervene between those two attempts.

**Choice.** You replied “Yeah, try again.” (T5). The agent reported “The third formatter still fails.” (T6). A cheap retry could have made sense if it tested a different theory. None was stated. Confidence is high that a retry occurred and moderate that changing course here would have helped.

**A message you could have sent at T5**

> Pause the formatter changes. Compare the row IDs on screen and in the export input. If they already differ, stop and show me where. If they match, explain what another formatter would test.

## Replay 2 · The useful interruption

At T6 the agent finally showed two different orders. You asked “Where do they first differ?” (T7). The agent then reported “The writer gets 18, 41 from the unsorted store.” (T8). The test passed after the reported switch to the table selector. You narrowed the search while leaving implementation to the agent. The sequence is clear. We cannot tell how quickly the agent would have found the issue alone.

## Replay 3 · Protecting the finish

“While I'm here, I could rebuild the whole toolbar.” (agent, T8) was an offer, with no evidence that extra work had started. “Skip the toolbar.” (you, T9) protected the original goal. You spent the next check on a CSV edge case instead. The agent reported a correctly quoted name and disclosed an untested state at T10. High confidence that you made a deliberate scope choice.

## One experiment

For the next two bugs, mark the first repeated failure and whether the next step produced evidence that ruled out an explanation. Note any case where pausing got in the way. Try this at kickoff.

> After two attempts with the same result, pause. Tell me which assumption is still untested and propose the smallest comparison that could disprove it. Continue independently when the evidence points to a new path within scope.
