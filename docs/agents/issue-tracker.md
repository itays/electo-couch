# Issue tracker: Linear

Issues and PRDs for this repo live in Linear. Use the **Linear MCP server** (`mcp__linear__*`) for all operations — there is no CLI.

- **Workspace team**: `ItaySidis` (id `c3c4a317-ecee-46e5-8dc2-659f265744d3`). Pass `team: "ItaySidis"` when creating.
- **Setup**: the server is registered via `claude mcp add --transport http linear https://mcp.linear.app/mcp`, authenticated with OAuth through `/mcp`. If the `mcp__linear__*` tools aren't present, the server isn't connected in this session — say so rather than falling back to `gh`.

## Conventions

- **Create an issue**: `save_issue` with `title` and `team` and **no `id`**. `description` is Markdown — pass literal newlines, never `\n` escapes.
- **Update an issue**: `save_issue` **with `id`** (the identifier, e.g. `ITA-12`). Same tool as create; `id` is what distinguishes them.
- **Read an issue**: `get_issue` with `id`. It does **not** include comments — call `list_comments` with `issueId` for those, and pass `includeRelations: true` when blocking/related edges matter.
- **List issues**: `list_issues`, filtered by `team`, `state`, `label`, or `assignee` (`"me"` for yours). Note `includeArchived` defaults to **true** — pass `false` for open work.
- **Comment**: `save_comment` with `issueId` and `body`. Reply in-thread with `parentId`.
- **Close**: `save_issue` with `id` and `state: "Done"` (or `"Canceled"`).

## Labels replace, they do not append

`save_issue`'s `labels` parameter **replaces the entire label set** — any label not in the array is removed. Never pass a bare `["ready-for-agent"]` to an issue that already carries `Bug`; it will silently strip it.

To add a label, read first and pass the union:

1. `get_issue` → read the current labels.
2. `save_issue` with `labels: [...existing, "ready-for-agent"]`.

To remove one, pass the existing set minus that label. Omitting `labels` entirely leaves them untouched — do that whenever you aren't deliberately changing them.

## States vs labels

Linear models workflow as **states**, which are exclusive — an issue is in exactly one. Labels are additive. Two of the five triage roles map to states rather than labels; see `docs/agents/triage-labels.md`.

Team states: `Triage`, `Backlog`, `Todo`, `In Progress`, `In Review`, `Done`, `Canceled`, `Duplicate`.

## When a skill says "publish to the issue tracker"

Create a Linear issue on team `ItaySidis` via `save_issue`.

## When a skill says "fetch the relevant ticket"

`get_issue` with the identifier, plus `list_comments` for the discussion.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a parent issue; **tickets** are its children.

- **Map**: an issue labelled `wayfinder:map` holding the Notes / Decisions-so-far / Fog body.
- **Child ticket**: an issue with `parentId` set to the map — Linear's native sub-issue relation. Label `wayfinder:<type>` (`research` / `prototype` / `grilling` / `task`). Claimed by setting `assignee`.
- **Blocking**: Linear's native `blockedBy` / `blocks` on `save_issue`. Both are **append-only** — use `removeBlockedBy` / `removeBlocks` to clear an edge. Read edges with `get_issue` and `includeRelations: true`.
- **Frontier query**: `list_issues` with `parentId: <map>`, `includeArchived: false`; drop any with an open blocker or an assignee; first in map order wins.
- **Claim**: `save_issue` with `id` and `assignee: "me"` — the session's first write.
- **Resolve**: `save_comment` with the answer, `save_issue` with `state: "Done"`, then append a context pointer to the map's Decisions-so-far.

The `wayfinder:*` labels above are not created yet — create them with `create_issue_label` on first use.
