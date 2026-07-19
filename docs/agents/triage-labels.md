# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles onto Linear.

Linear is not a flat-label tracker: it models workflow as **states** (exclusive — an issue is in exactly one) and **labels** (additive). Two of the five roles are states here, because Linear already models those concepts natively and a same-named label would duplicate them. The other three have no Linear equivalent and are labels.

| Role in mattpocock/skills | In our tracker    | Mechanism | Meaning                                  |
| ------------------------- | ----------------- | --------- | ---------------------------------------- |
| `needs-triage`            | `Triage`          | **State** | Maintainer needs to evaluate this issue  |
| `needs-info`              | `needs-info`      | Label     | Waiting on reporter for more information |
| `ready-for-agent`         | `ready-for-agent` | Label     | Fully specified, ready for an AFK agent  |
| `ready-for-human`         | `ready-for-human` | Label     | Requires human implementation            |
| `wontfix`                 | `Canceled`        | **State** | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), apply the corresponding **state or label** from this table — read the Mechanism column before reaching for `labels`.

## How to apply each

- **State roles** (`needs-triage`, `wontfix`): `save_issue` with `id` and `state: "Triage"` / `state: "Canceled"`. States are exclusive, so this *moves* the issue — a `wontfix` issue leaves whatever state it was in.
- **Label roles** (the other three): `save_issue` with `id` and `labels`. **`labels` replaces the whole set** — read the issue's current labels first and pass the union, or you will strip `Bug` / `Feature` / `Improvement`. See `docs/agents/issue-tracker.md`.

The three label roles exist on team `ItaySidis`. `ready-for-agent` and `ready-for-human` are mutually exclusive in practice, but Linear will not enforce that — don't leave both on an issue.

## Prerequisite

`needs-triage` depends on Linear's **Triage inbox** being enabled for the team (Settings → Teams → ItaySidis → Triage). If `list_issue_statuses` shows no `Triage` state, it isn't on: fall back to leaving the issue in `Backlog` and say so, rather than inventing a `needs-triage` label that splits the vocabulary in two.

Edit the middle columns to match whatever vocabulary you actually use.
