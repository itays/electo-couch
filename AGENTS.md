# electo-couch

## Agent skills

### Issue tracker

Issues live in Linear (team `ItaySidis`), reached through the Linear MCP server — there is no CLI. Note that `save_issue` replaces the full label set rather than appending. See `docs/agents/issue-tracker.md`.

### Triage labels

Linear models workflow as states, so two of the five canonical roles are states (`needs-triage` → `Triage`, `wontfix` → `Canceled`) and three are labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Output structure

Prefer clear, precise language. When the user requests simplified technical English or plain language, follow ASD-STE100 / ISO 24495-1 principles and the project’s CONTEXT.md ubiquitous language.
