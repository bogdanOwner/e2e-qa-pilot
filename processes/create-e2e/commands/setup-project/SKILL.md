---
name: setup-project
description: >-
  Fill in .e2e-qa-pilot/project.md for this repository. Inspects the repo and
  the connected tools first, then asks one batch of questions for what it
  cannot detect. Use after init, when a project changes its ticket, branch,
  case tool, Figma, feature flag, or frontend repository setup, or when the
  person asks to set up e2e-qa-pilot.
---

# Set up the project file

Input: none. Output: a filled `.e2e-qa-pilot/project.md` that the person approved, and a short result that ends with numbered next steps and a first case to send. This skill writes no spec, opens no pull request, and writes nothing outside `.e2e-qa-pilot/`. It commits only the setup files, and only after the person says yes in step 5.

How the file is read, section by section: [project-config.md](../shared/project-config.md). Read it first.

## 1. Look before asking

Detect what you can. Do not ask about anything you find.

- The file: read `.e2e-qa-pilot/project.md`. A filled section stays unless the person asks to change it. If the file is missing, the tool result includes the template. Write the file from that template. Without the tool result, copy `templates/project.md` from the e2e-qa-pilot package, or use the `## Heading` lines listed in [Sections](../shared/project-config.md#sections).
- Git: `git remote -v`, `git symbolic-ref refs/remotes/origin/HEAD`, `git branch -r`, and the last 20 branch names from `git for-each-ref --sort=-committerdate --count=20 refs/remotes/origin`. Look for a ticket id in branch names (`DEV_1234_...`, `PROJ-123-...`) and name the shape you see. Read `git log -20 --format=%s` for the commit subject shape.
- Playwright: find the config file and read `testDir`, the folder of existing specs, and whether specs import a fixture or page objects. Read `package.json` scripts for the test command.
- Screenshots: `Screenshots:` in `## Test layout` answers `png_dir`, the folder every run writes its PNG evidence to and links from the pull request. It is one fixed path with no placeholder such as `<feature>`. If the repository already keeps reference screenshots (for example per feature under `docs/`), do not reuse that folder, because run PNGs such as `step-01.png` would mix with them or overwrite them. Recommend a separate fixed folder, for example `docs/e2e-evidence`, and name the reference folder under `## Rules`.
- Editor tools: list only the server names in the project's `.cursor/mcp.json` and `.mcp.json`, and in the user's `~/.cursor/mcp.json` and `~/.claude.json`, for example `jq '.mcpServers | keys' .mcp.json`. Do not open or print the whole file, because `env` and `headers` often hold tokens. Match each server name against the tools you know, for example a case tool (Qase, TestRail, Xray, Zephyr), a design tool (Figma), and a feature-flag tool (GrowthBook, LaunchDarkly, Unleash, Statsig). A server that matches none is not guessed: ask what it is for. An MCP server can also come from an editor plugin and not appear in any of these files, for example the Cursor Figma plugin. Count a server you can call in this session as connected, and name it as the session shows it.
- Tools the team uses: `project.md` is committed and describes the team, while MCP connections belong to each person. So a tool missing here may still be one the team uses. When the repository shows a tool in use (`figma.com` links in docs, cases, or existing skills; a flag helper or SDK; case ids in spec titles) and no server for it is connected here, do not decide alone. Ask in step 2. Without a yes, it is *found in code only*: do not write it in the file, and list it in the result instead.
- GitHub: `gh auth status`, then `gh repo view --json nameWithOwner,defaultBranchRef`. If the person named another repository, `gh repo view <owner/repo>` to confirm it can be read.

### Start from an example, for a complex setup

A complex setup has a ticket id and a case id in the branch name, feature flags, or a frontend repository. For one, read the closest file in [examples/](examples/) next to this skill:

- [jira-xray-launchdarkly.md](examples/jira-xray-launchdarkly.md): Jira key in the branch, Xray, LaunchDarkly, no Figma.
- [plane-qase-growthbook.md](examples/plane-qase-growthbook.md): Plane number in the branch, Qase, Figma per case, GrowthBook, frontend repository.

The examples show how each section is written. They are not answers. Keep only what this project uses, with this project's names and values. Do not copy a tool, name, or value from an example.

## 2. Ask once

Send one message with every question that is still open, at most 3, each with the value you recommend, so the person can reply "yes". If more are open, ask the 3 that matter most and leave the rest for later. Skip a section the project does not use. Questions you may need:

- Ticket: tracker (Jira, Linear, Plane, GitHub Issues, or none), required or not, the id format, and whether `{ticket_id}` is the full key or only the number.
- Branch & commit: start branch, pull-request base, the branch pattern (use an optional group for an id that is not always there), the commit subject.
- Case tool: which server, how to fetch a case by id, how to update it, and whether the case id belongs in the branch.
- Design: whether Figma is used, and whether it is for every case or only a case with a Figma link.
- Feature flags: which server, which environment to read, and what to do when a flag is off.
- Context repos: which repositories, and what to read in them.
- Test layout: only if it could not be detected.
- A tool the repository uses with no server connected here: does the team use it through an MCP server, and what is the server called in the editor? Recommend yes, with the usual name (for example `figma`). Example: "Your repository has Figma links, but no Figma server is connected in this chat. Does the team use a Figma MCP? ⭐ Yes, named `figma`: I write `Figma: on`, and you connect it in your editor before a design case."

Do not ask for a token, a key, or a password. If the person pastes one, do not write it down. Tell them to move it into the editor's MCP configuration.

## 3. Write

Edit `.e2e-qa-pilot/project.md` only, except for `test_command` below. Fill the sections you have answers for, as short `Name: value` lines and plain sentences. The template's block quotes and code blocks are guidance and examples. Write your answers as plain lines under the heading, and delete the quote and example of every section you filled or skipped, so the file holds only answers. Leave the heading of a section the project does not use, with nothing under it. Delete the introduction quote at the top once the file is filled. Do not write a value that was not detected and not answered.

Fill `## Feature flags` only when a flag MCP server is connected, or the person said in step 2 that the team uses one. A flag tool found only in code leaves the heading empty, so no flag check runs. The same holds for `## Design` and `## Case tool`: a tool the person confirmed is written with the server name they gave, even when it is not connected here.

Never write a password, a token, or a key, including a test-user password. Name the env var or the file the tests read it from instead.

Common keys that belong in `settings.md` (`test_command`, `pr_mode`, labels) stay there. If you detected a `test_command` and the settings file has none, offer it and write it only after approval.

Then show the finished file to the person and ask for a yes. Do not commit it here. Step 5 offers the commit.

## 4. Check

Before you finish, confirm each of these and say which you could not check:

- Every MCP server the file names appears in an MCP configuration, or is available in this session from an editor plugin. A server the person confirmed in step 2 but that is not connected here is not a failure: say it is not connected for this person, and that each person connects it in their own editor before a case that needs it.
- `gh` can read every context repository.
- The branch pattern gives a name that passes `git check-ref-format --branch` for an example id and title, with and without a case id.
- No section holds a secret.

## 5. Finish

End with a short result, not a report. Someone who installs e2e-qa-pilot for the first time must know exactly what to do next without opening another file. Write these four parts in this order, and write nothing after the last one.

**1. Set up.** One line for each thing you set, with ⭐ next to each recommended choice you made. When existing branch names write the case id in capitals, add one line saying that new branches write it in lowercase.

**2. Not connected for you.** Leave this part out when nothing is missing. Otherwise:

- Each tool the team uses that is not connected in this editor: the server name `project.md` uses, where to add it, and what does not work until then. Where to add it: the person's own configuration (`~/.claude.json` for Claude Code, `~/.cursor/mcp.json` for Cursor), because the entry usually holds a token. A committed `.mcp.json` only for an entry with no credential.
- Tools found in code only, and what connecting each one as an MCP server would add.
- Anything you assumed and could not check, such as an environment name in a flag tool.

**3. Next steps.** One numbered list. Each step is one action with the exact command or text to use. In this order:

1. Connect each tool from part 2 that the first case needs. Leave this step out when none is missing.
2. Review the files, listed by path: `.e2e-qa-pilot/` and each editor file `init` wrote.
3. Commit them on their own branch from the start branch, not on a feature branch. Name it `chore/e2e-qa-pilot-setup`. Setup is not the work of a ticket, so do not ask for a ticket id for it. A run that creates a branch does not start while these files are uncommitted. Do not commit `.cursor/mcp.json` or `.mcp.json` if it holds a credential or is gitignored.
4. Restart the editor and open a new chat, so the e2e-qa-pilot tools load. Cursor: reload the window. Claude Code: quit and start it again in this folder.
5. Send the first case below.

**4. First case.** The text to send, in a code block, then one closing question: `Commit these files on chore/e2e-qa-pilot-setup?` After a yes, create that branch from the start branch, commit only the files listed in step 2 with the subject `chore: set up e2e-qa-pilot`, and do not push. Without a yes, do not commit.

### Choose the first case

The first case shows how this team will work every day. Pick its form from `## Case tool`:

- **A case tool is set and connected here.** Send a real case id: `Review case <id> with e2e-qa-pilot and implement it if it is ready.` Pick a case that no existing spec covers yet (compare spec titles and any case ids in them), fetch it to confirm it exists, and check that each step has an expected result. If you cannot list cases, write `<CASE-ID>` and say in one line where the person finds an id.
- **A case tool is set but not connected here.** Step 1 of the next steps connects it. Send `Review case <CASE-ID> with e2e-qa-pilot and implement it if it is ready.` and say in one line where the person finds an id. Do not write a pasted case in its place.
- **No case tool.** Write a pasted case, with the rules below.

When `## Ticket` says an id is required, end the line with `Ticket: <TICKET-ID>` and say in one line what replaces it, with the format from `project.md` (for example `DEV-1490`). Without the ticket, the first run stops to ask for one. Never fill in a ticket id or a case id you were not given. Each placeholder is in angle brackets and is explained in the line under the code block.

A pasted case:

- Written from a real page or flow in this project that no existing spec covers yet. Check its title against the spec titles with the duplicate rule in [workflow.md](../shared/workflow.md#duplicates), because a duplicate ends the first run with no spec and no pull request.
- Each `Expected:` result is something a person sees on the page (a heading, a button, a message), not a status code, a request, or another network detail.
- Quote exact text only when you saw it in an existing spec, a page object, or the running app. Text from docs or a design is not checked: describe the element instead, for example `An error message is shown under the form.` A wrong quote fails the first run for a reason that has nothing to do with the tool.
- 3 to 4 numbered steps with one action and one `Expected:` result each, and no "or" and no "if". Prefer a flow that needs no new account or special test data.
- Start it with `Review this case with e2e-qa-pilot and implement it if it is ready:` and a `Title:` line.

## Tool contract

`setup_project`

- Inputs: none, plus `.e2e-qa-pilot/project.md` and `.e2e-qa-pilot/settings.md`
- Result: a filled project file the person approved, or a list of open questions
- The agent asks once, does not guess, and never writes a secret
- The result lists tools found in code only, ends with numbered next steps and a first case that follows `project.md`, and commits the setup files only after a yes
