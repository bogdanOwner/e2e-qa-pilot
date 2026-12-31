# Create e2e

Author end-to-end coverage from one case. A case id or pasted case text, plus `.e2e-qa-pilot/settings.md` and `.e2e-qa-pilot/project.md`, are the inputs. [review-case](commands/review-case/SKILL.md) is the only router for a case. A case tool is required only for a case id.

```mermaid
flowchart TD
  reviewNode[review-case]
  implNode[implementation command]
  readyNode[Behavior matches and evidence is adequate]
  minorNode[Minor text difference only]
  assertNode[Functional or unresolved assertion]
  shotNode[Required screenshot evidence fails]
  modeNode{pr_mode}
  readyPr["PR labeled e2e:ready"]
  minorPr["PR labeled e2e:minor-text-diff"]
  draftPr["Draft PR labeled e2e:mismatch"]
  askNode[Ask then continue only if authorized]
  reviewNode -->|case not ready| askClarify[Ask and do not invent]
  reviewNode -->|case ready same turn| implNode
  implNode --> readyNode
  implNode --> minorNode
  implNode --> assertNode
  implNode --> shotNode
  readyNode --> readyPr
  minorNode --> minorPr
  assertNode --> modeNode
  shotNode --> modeNode
  modeNode -->|create_pr_for_review| draftPr
  modeNode -->|ask_before_pr| askNode
```

`figma: off` in the settings file ignores a Figma URL and sends the case to [add-from-steps](commands/add-from-steps/SKILL.md). A missing `pr_mode` means `create_pr_for_review`. The server does not parse or enforce it. Apply one label: `e2e:ready`, `e2e:minor-text-diff`, or draft `e2e:mismatch`. Nothing is auto-merged. Assertion findings and screenshot findings stay separate.

| Command | When |
|---------|------|
| [review-case](commands/review-case/SKILL.md) | First. Ready checks, one question per hole, update that same case when it came from an id, then route |
| [add-from-design](commands/add-from-design/SKILL.md) | The case has a `figma.com` URL and `figma: on` |
| [add-from-steps](commands/add-from-steps/SKILL.md) | No Figma URL, or `figma: off` |
| [check-regression](commands/check-regression/SKILL.md) | An existing test fails. Starts from a CI run URL or a spec path and reports a verdict with proof: is it a real regression or not. Updates a test only after a yes. Takes no case |
| [setup-project](commands/setup-project/SKILL.md) | Once per project, and when its setup changes. Fills in `.e2e-qa-pilot/project.md`. Takes no case |

Shared rules: [ready-rules.md](commands/shared/ready-rules.md), [pr-evidence.md](commands/shared/pr-evidence.md), [project-config.md](commands/shared/project-config.md) (how `.e2e-qa-pilot/project.md` is read), and [workflow.md](commands/shared/workflow.md) (case title, duplicate check, branch name, git steps, where files live).

Install with `npx e2e-qa-pilot init` in your project. What to ask, the input contract, and the tool results are in `mcp.md` in the e2e-qa-pilot package and repository.
