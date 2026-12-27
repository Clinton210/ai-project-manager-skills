// The six areas are coaching prompts. A single match never becomes a personal grade.
export const skills = [
  {
    key: 'goal', name: 'Defining success',
    extra: /\b(?:must (?:show|display|return|export|keep|preserve|support|work|handle|load|include|exclude)|accept (?:it|this) (?:when|if)|in (?:the )?(?:original|same|fixture|input|display|ascending|descending) order|target (?:latency|time|speed|output)|within \d+ (?:ms|seconds?)|at (?:least|most) \d+ (?:rows?|items?|seconds?))\b/i,
    question: 'Could the agent tell what a good result would look like?',
    strength: 'You gave the agent a condition it could check.',
    caution: 'The request leaves the finish line open. That can work for exploration. For delivery, agree on one example first.',
    next: 'Give one input and the result you expect.',
    experiment: 'Before the first edit, give one example of success. At handoff, check whether the agent used that same example.',
    prompt: 'Before starting, restate the goal as one concrete example with an expected result. Flag any ambiguity that would change the work.',
    positive: /\b(?:acceptance criteria|definition of done|done (?:means|when|if)|success (?:means|looks like)|(?:i(?:'ll| will) accept|it (?:must|should|needs to)|users? (?:can|should be able to)|i (?:expect|should (?:see|be able to)))\s+[\w]|expected (?:result|output|behavior)|when .{2,70},? (?:then |i should |it should )|so (?:that )?(?:i|we|users?|customers?|they) can )/i,
    risk: /^(?:(?:please|just)\s+)*(?:make (?:it|this) (?:better|good|work|awesome|great|faster|perfect)|fix (?:it|everything|this)|build (?:me )?(?:something|anything)(?: cool)?|do (?:it|whatever))[\s.!?]*$/i
  },
  {
    key: 'scope', name: 'Scope & trade-offs',
    question: 'Did you decide what belonged in this change?',
    strength: 'You named a boundary or explicitly deferred work.',
    caution: 'A short approval may have widened the scope. Check whether the extra work was a necessary trade-off.',
    next: 'Separate the essential change from possible follow-ups.',
    experiment: 'Record one non-goal at kickoff. When an extra change comes up, check whether it is required for acceptance before approving it.',
    prompt: 'Keep the change focused on the agreed outcome. If you find adjacent work, explain whether it blocks delivery and wait for approval before expanding scope.',
    positive: /\b(?:out of scope|non-goals?|only (?:change|modify|touch|fix|implement|work on)|(?:leave|keep) .{1,60} (?:alone|out|unchanged|intact|as is)|keep (?:the |our )?(?:existing|current)|keep (?:it|this|the change) (?:to|focused|limited)|no (?:new|extra|unrelated|additional|other) |(?:don't|do not|avoid|skip|defer|exclude|postpone) (?!(?:the |any )?(?:test|check|verification))(?:touch|chang|add|refactor|rewrit|the |any |this |that |it\b)|stick to|instead of (?:adding|changing|building)|for now (?:only|just))\b|\b(?:don't|do not|avoid) (?:touch|chang|add|refactor|rewrit)\w*/i
  },
  {
    key: 'plan', name: 'Delegation & planning',
    extra: /\b(?:(?:show|tell|send|give) (?:me|us) .{1,60}before (?:we|you)|after (?:each|every) (?:phase|step|milestone)|pause (?:after|when|before)|(?:get|wait for) approval|(?:make|propose|outline) (?:a |the )?(?:milestone|checklist|sequence))\b/i,
    question: 'Did the agent know when to work independently and when to check in?',
    strength: 'You set a sequence, checkpoint or limit on the agent’s autonomy.',
    caution: 'Broad permission can be useful for a prototype. Check whether a costly or irreversible step needed a checkpoint.',
    next: 'Name one decision the agent can make and one to bring back.',
    experiment: 'Set one checkpoint before a risky change. At handoff, note whether the agent made progress independently up to that boundary.',
    prompt: 'Take the smallest reversible step first. Proceed independently within scope. Check with me before changing a public interface, adding a dependency or taking an irreversible action.',
    positive: /\b(?:check (?:in )?with me|ask (?:me |for approval )?before|wait for (?:my )?(?:approval|confirmation|go-ahead)|before (?:you )?(?:edit|chang|writ|cod|implement|deploy|delet|start)\w*|(?:show|give|propose|outline|make|write) (?:me )?(?:a |the |your )?(?:short )?plan|start (?:by|with)|first .{3,100}\bthen\b|break .{1,25} into|one (?:step|file|change) at a time|if .{1,70}(?:stop|pause|ask me)|work independently (?:until|within)|checkpoint|after (?:two|2) (?:tries|attempts))/i,
    risk: /\b(?:don't ask me (?:anything|any questions)|do whatever (?:it takes|you want)|change anything you want|you have (?:full|unlimited) (?:access|permission|control)|no need (?:to ask|for approval))\b/i
  },
  {
    key: 'steer', name: 'Steering',
    question: 'When progress stalled, did the next step test a different idea?',
    strength: 'You interrupted a possible loop or asked for evidence that could change the approach.',
    caution: 'A retry followed a repeated problem. Check whether it tested anything new. A known transient failure may justify a retry.',
    next: 'Before another retry, ask what new evidence it could produce.',
    experiment: 'At the next repeated failure, ask for one assumption and one small test. Note whether the next step ruled out a cause or simply repeated the attempt.',
    prompt: 'After two attempts with the same result, pause. Show the evidence, name the assumption still in doubt and suggest the smallest test that could rule it out. Wait before trying another variation.',
    positive: /\b(?:stop (?:trying|changing|guessing|repeating|tweaking|retrying)|change (?:course|direction|tack|approach)|try a different (?:way|approach|strategy)|back up|step back|go back to|revert .{1,32}(?:and|then)|what (?:evidence|assumption|changed|would disprove|have we ruled out)|where (?:does|do|did) .{1,48}(?:differ|diverge|break)|isolate (?:the|a)|test (?:that|the|this) (?:assumption|hypothesis)|smallest (?:test|repro)|root cause|before (?:retrying|trying again))\b/i
  },
  {
    key: 'verify', name: 'Verification',
    extra: /\b(?:what happens (?:with|when|if)|how (?:does|did|will) (?:it|this|that) handle|show (?:me|us) (?:both|the actual|before and after)|what (?:did you test|have you tested|is (?:still )?untested)|(?:check|cover) (?:both|edge cases)|can (?:we|you) reproduce)\b/i,
    question: 'Did you ask for or check evidence against the original goal?',
    strength: 'You requested a check or described one you performed.',
    caution: 'A check appears to have been skipped or left open. Check whether accepting that uncertainty was deliberate.',
    next: 'Ask for the expected and actual result on one edge case.',
    experiment: 'Choose one normal input and one edge case. Before sign-off, compare what you expected with what the agent actually checked.',
    prompt: 'Show the expected and actual result for the main case and one edge case. Separate checks you ran from checks you could not run. Flag any remaining risk before calling it done.',
    positive: /\b(?:run (?:the |a |all |your |our |unit |integration |regression |full |existing )*(?:tests?|suite|checks?|build|lint|pytest|npm test|test suite)|(?:add|write|include|show|start with) (?:me )?(?:a |the |some |failing |regression |unit |integration |actual )*(?:test|proof|output|screenshot|result)|(?:verify|validate|reproduce|double.check) (?:the|this|that|it|with|in|on|whether)|check (?:that|whether|the output|the result|the logs|the edge|it works)|(?:did you|have you) (?:run|test|check|verify)|i (?:checked|verified|tested|confirmed|tried|ran) |how (?:did you|can (?:we|i)) (?:test|verify|check)|test (?:with|that|the |it |this |an? )|compare .{1,50} (?:with|against|to) )/i,
    risk: /\b(?:skip (?:the |any )?(?:tests?|testing|verification|checks?)|no (?:need to (?:test|verify|check)|tests? (?:needed|required))|(?:don't|do not) (?:bother )?(?:testing|test|verify|run (?:the |any )?tests?))\b/i
  },
  {
    key: 'close', name: 'Closure & handoff',
    extra: /\b(?:that(?:'s| is) (?:enough|all we need)|that covers (?:the|our|it)|ready for (?:the )?(?:demo|release|handoff)|let's (?:ship|stop here|merge)|no (?:deployment|release)|stop (?:there|for now)|that (?:works|looks good) for me)\b/i,
    question: 'Was there an explicit decision about shipping, stopping or remaining work?',
    strength: 'You signaled acceptance, a stopping point or a handoff.',
    caution: 'This sign-off followed an open check. Make the residual risk and the follow-up explicit.',
    next: 'State what you accept and what still needs an owner.',
    experiment: 'At handoff, write a one-line decision and name any deferred check. See if another person could tell what is safe to ship.',
    prompt: 'At handoff, list what changed, evidence for acceptance and any unresolved risks. Tell me what decision is needed to ship, defer or stop.',
    positive: /\b(?:ship (?:it|this|the change)|ready to (?:ship|merge|release)|merge (?:it|this|the pr)|i (?:accept|approve|sign off|am satisfied)|(?:that|this|it) (?:works (?:now|for me)|is done|meets (?:the|my)|solves|fixes)|we(?:'re| are) done|wrap (?:it|this) up|stop (?:here|the project)|call (?:it|this) done|hand ?off|track .{1,60} (?:as|for) (?:a )?follow.up|document (?:the )?(?:remaining|outstanding)|summari[sz]e (?:the |what )?(?:changes|risks|remains))\b/i
  }
]

// Real decisions involve trade-offs. Each exercise includes feedback for all alternatives.
export const drills = {
  goal: {
    situation: 'A teammate asks for a “faster dashboard.” The agent is ready to add a cache. You have no measurement yet.',
    choices: [
      ['Approve a cache and measure after launch.', 'A cache might help. Without a baseline you cannot tell whether it solved the right delay.'],
      ['Pick a slow workflow, measure it and agree on a target first.', 'You can compare the result against the same workflow and choose the implementation after measuring.'],
      ['Ask the agent to optimize every database query.', 'That broadens the task before locating the bottleneck.']
    ], best: 1
  },
  scope: {
    situation: 'A two-line bug fix passes its regression test. The agent offers to rewrite a neighboring module while the file is open.',
    choices: [
      ['Ask if the rewrite is needed for the fix. Defer it if independent.', 'This protects the tested change while leaving room for a real dependency.'],
      ['Approve both while the context is fresh.', 'Shared context helps, but the larger change may cost more to review or undo.'],
      ['Reject all cleanup permanently.', 'You can keep this release small without ruling out useful cleanup later.']
    ], best: 0
  },
  plan: {
    situation: 'The agent can add a setting with a small UI change, but might need a data migration. The project is already in use.',
    choices: [
      ['Wait for your approval after every file edit.', 'Frequent approvals can obscure the decision that actually carries risk.'],
      ['Ask for the entire change at once.', 'The migration may commit you to a costly decision before you have seen the options.'],
      ['Allow a reversible prototype. Request a migration plan before changing data.', 'The agent can make progress while reserving a consequential decision for you.']
    ], best: 2
  },
  steer: {
    situation: 'The agent has changed two formatters. The same ordering error remains. It offers to try a third formatter.',
    choices: [
      ['Try one more formatter with the same input.', 'That could help if there is a new hypothesis. Ask what this attempt would distinguish.'],
      ['Compare row IDs before and after formatting. Stop if they already differ upstream.', 'A small comparison separates an ordering bug from a formatting bug.'],
      ['Take over and rewrite the exporter yourself.', 'Before taking over, get evidence about which part of the pipeline needs attention.']
    ], best: 1
  },
  verify: {
    situation: 'The agent says all unit tests pass. The original bug only appeared in a browser after refreshing.',
    choices: [
      ['Request the original refresh check and ask what still could not be tested.', 'The evidence now addresses the user-visible failure, and any gap stays visible.'],
      ['Run the same unit tests again.', 'Repetition may catch a flaky test, but it does not cover the missing interaction.'],
      ['Accept based on the test count.', 'A large passing suite can still miss one critical workflow.']
    ], best: 0
  },
  close: {
    situation: 'The main workflow is verified. A rare browser remains untested, and the agent asks whether to continue.',
    choices: [
      ['Say “great” and move on.', 'The team may not know whether the work was accepted or who owns the outstanding check.'],
      ['Keep testing indefinitely.', 'Decide which environments matter for release so the agent has a stopping point.'],
      ['Decide whether that browser blocks release. Record the decision and an owner.', 'You have made the trade-off explicit and given the remaining work a destination.']
    ], best: 2
  }
}
