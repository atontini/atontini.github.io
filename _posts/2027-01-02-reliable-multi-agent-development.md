---
title: "Engineering Reliable Multi-Agent Development Workflows"
description: "Managing AI-assisted development through isolated worktrees, explicit ownership, reproducible handovers and independent verification."
date: 2027-01-02 08:45:00 +0100
categories: [ai, software-engineering, open-source]
tags: [AI agents, Git, worktrees, testing, automation]
---

Running several coding agents in parallel changes the nature of software development. Investigations that previously had to happen sequentially can proceed independently, but the integration of their results becomes an engineering problem in its own right.

While maintaining TokenSave, I have encountered situations where an agent reached its usage limit before completing an investigation, where several changes affected the same repository and where useful findings needed to be transferred to another development tool. These situations have influenced how I organize AI-assisted work.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Isolation before parallelism

Two agents modifying the same checkout can interfere with each other through the working tree, index, build outputs or generated files. Separate branches do not provide isolation if both processes are operating in the same working directory.

Git worktrees provide a useful mechanism for maintaining distinct checkouts of a repository:

```bash
git fetch origin
git worktree add -b fix/query-regression ../query-regression origin/main
git worktree add -b fix/startup-regression ../startup-regression origin/main
```

Each task has a separate working directory and branch. The repository still shares Git objects and references, so worktrees are not a complete process or security sandbox. Builds and tests may also use shared caches or databases that require their own coordination.

The appropriate isolation boundary depends on which resources the task can modify.

## Give each agent a measurable objective

A broad instruction to improve a repository encourages an agent to discover problems and expand the scope indefinitely. The resulting changes can be difficult to review because there is no clear definition of completion.

I prefer to identify the observable failure, relevant constraints and acceptance criteria before implementation. For a regression fix, this might mean reproducing the failure, adding a test, making the smallest coherent correction and running the affected test suite.

An agent investigating a problem need not have the same permissions as an agent implementing a known fix. Read-only investigations can produce useful findings without creating speculative patches.

## Preserve interrupted work

A model usage limit can interrupt an agent at an inconvenient point. The current conversation is not a reliable substitute for a durable engineering record.

Before transferring an unfinished task, I want to capture the working directory state:

```bash
git status --short
git diff
git diff --cached
git log -5 --oneline
```

The handover should identify what changed, which checks ran, which assumptions remain unverified and what the next action should be. An isolated work-in-progress branch can preserve reviewed local changes when necessary, but secrets, generated files and unrelated modifications must be excluded before committing.

A second agent should be able to resume from that record rather than repeating the entire investigation.

## Review the result rather than the narrative

An agent can produce a convincing explanation of a change without implementing it correctly. Its summary is useful for navigating the diff, but it does not replace independent verification.

For a Rust change, relevant checks might include:

```bash
cargo fmt --all -- --check
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
```

The exact commands should follow the repository's supported feature matrix and CI policy. A passing default-feature build does not prove that every supported platform or feature combination works.

For code review, I pay particular attention to scope expansion, weakened assertions, silent fallbacks and changes to public contracts. These are places where a superficially successful fix can introduce additional maintenance costs.

## Integrate changes deliberately

Parallel tasks that are independent at the start may converge on the same abstraction. A successful merge does not establish that their behavior remains compatible.

I want integration to occur against an up-to-date base, with relevant tests repeated after conflicts are resolved. When two tasks modify the same invariant, it may be better to serialize them or redesign the shared boundary first.

| Stage | Required evidence |
| --- | --- |
| Investigation | Reproduction or grounded findings |
| Implementation | Focused diff and regression coverage |
| Handover | Remaining work and verification status |
| Review | Independent inspection and relevant tests |
| Integration | Validation against the combined changes |

## Conclusion

Multiple agents can increase the amount of work performed concurrently. The benefit depends on whether the resulting changes can be understood, verified and integrated without introducing disproportionate coordination costs.

I regard agents as participants in a development workflow, not as substitutes for that workflow. Clear ownership, isolated state, durable records and testable acceptance criteria remain necessary regardless of who writes the code.

## References

- [Git worktree documentation](https://git-scm.com/docs/git-worktree)
- [Cargo test documentation](https://doc.rust-lang.org/cargo/commands/cargo-test.html)
- [TokenSave CLI](https://github.com/tokensave-dev/tokensave-cli)
