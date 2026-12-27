# Contributing

A good contribution helps someone understand a specific project decision. One short fictional transcript, the interpretation you expected and a counterexample are especially useful.

## Keep histories private

Do not attach real exports, private conversations, screenshots of real work, keys, local paths, employee names or customer data. Recreate the issue with a made-up conversation. Keep personal files outside the repository. The ignore list is a convenience and cannot protect arbitrary files.

## Source map

- `prompts/review.md` is the source for the installable skill. Edit the prompt and rebuild. The other prompts cover rehearsal, comparison and kickoff.
- `src/transcript.mjs` reads dialogue. `src/skills.mjs` contains the skill descriptions, rules and exercises. `src/review.mjs` interprets decisions. `src/report.mjs` formats private and quote-free output.
- `src/site.*` defines the public prompt and download page. `src/app.*` defines the offline tool. Keep transcript processing off the public page. Preserve the local-file restriction, text-only rendering and restrictive content security policy.
- `scripts/build.mjs` embeds those files into two standalone HTML documents using Node built-ins. Keep shared modules free of naming collisions and use one-line named imports. The bundler is intentionally small.
- `docs/` is the public static site. Only generated pages, the skill ZIP and `.nojekyll` belong there.

## Build and test

Node.js 20+ and Python 3.9+ are enough for the core checks. The distributed pages and skill are checked in so people can use them without building anything.

```sh
npm run build
python scripts/skill_zip.py
npm test
python scripts/skill_zip.py --check
```

Use `python3` if that is how your system names Python. The tests exercise import shapes, branch handling, masking, decision logic, evidence fidelity, privacy, the CLI and reproducibility. The ZIP is built without variable timestamps. Include the regenerated files in your changes.

An optional browser test uses `playwright-core` and a locally installed Chromium-based browser. Set `CHROME_PATH` to the full path to the executable. From a development checkout you can run the following.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core
node scripts/browser-check.mjs
```

This starts a temporary server on the loopback interface for the public page, checks downloads, switches the browser context offline and runs the reviewer on synthetic data. It uses a simulated clipboard. The distributed tool has no Playwright dependency.

## Review a change

- A phrase that sounds good can appear inside a quote, an instruction to skip a check or the agent’s own output. Test both a true match and a near miss.
- Check that each excerpt occurs in the cited, appropriately attributed turn after masking. Do not invent missing evidence.
- Make sure a repeated agent update, an incomplete conversation or a reasonable change of plan does not become an automatic criticism.
- For prompt changes, try the [invoice](examples/invoices.txt) and [preview](examples/preview.txt) cases in separate conversations. Check whether the feedback respects their different stakes.
- Keep the example chats fictional. Do not include telemetry, remote assets, API key fields or automatically discovered histories.
