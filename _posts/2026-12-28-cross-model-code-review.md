---
title: "Cross-Model Code Review in TokenSave"
description: "An engineering case study on independent AI code review, Java semantic analysis, regression testing, and the limitations of cross-model verification."
date: 2026-12-28 09:00:00 +0100
categories: [rust, open-source, ai]
slug: cross-model-code-review
tags: [TokenSave, Rust, Claude, Codex, LLM, code review, testing]
---

In my [previous article]({% post_url 2026-12-12-measuring-ai-coding-tools %}), I discussed why token consumption alone is insufficient to evaluate AI coding tools. Correctness, verification effort, and the cost of repairing mistakes matter just as much.

While maintaining [TokenSave](https://github.com/tokensave-dev/tokensave-cli), I have also been experimenting with a different development workflow: using Claude Code and Codex to investigate the same change, challenge each other's findings, and implement corrections.

This article examines that workflow through a concrete example: [TokenSave Core pull request #56](https://github.com/tokensave-dev/tokensave-core/pull/56), which proposes changes to Java member call resolution. I use it to show how independent review fits into my workflow.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## The problem: a plausible call graph can still be wrong

TokenSave builds a semantic graph of source code to help coding agents navigate definitions, references, and relationships between symbols. Incorrect call edges can therefore affect the information an agent receives when investigating a repository.

[Issue #1437](https://github.com/tokensave-dev/tokensave-cli/issues/1437) exposed problems in Java call resolution. A method name alone is not sufficient evidence to identify its target. The receiver type, inheritance hierarchy, argument types, scope, and visibility all influence which declaration a call can reach.

Consider this simplified example:

```java
class Parent {
    void run() {}
}

class Child extends Parent {
    @Override
    void run() {
        super.run();
    }
}
```

A resolver that treats the method name as the primary signal could incorrectly connect `super.run()` to `Child.run()`, introducing a false recursive edge. The intended target is `Parent.run()`.

A similar problem occurs when a call on an external library type shares its name with a method declared in the indexed project. A confident-looking edge is not necessarily a correct edge. When the evidence is insufficient, leaving the call unresolved can be preferable to inventing a relationship.

## From implementation to independent review

Rather than relying on a single agent to implement the fix and validate its own work, I used both Claude Code and Codex to find problems and iterate on corrections.

The general workflow is straightforward:

1. Establish the original failure and the expected behavior.
2. Implement a focused change and add regression tests.
3. Ask another agent to independently inspect the requirements and the actual Git diff.
4. Investigate its findings and reproduce potential failures before accepting them.
5. Correct confirmed defects and run the relevant tests again.
6. Review the final change as a maintainer before merging.

The reviewer should not merely summarize the implementation or confirm that it looks reasonable. Its responsibility is to search for counterexamples: inputs, states, and interactions that invalidate the implementation's assumptions.

I do not consider the roles permanent. Either model can implement a correction or investigate a potential defect. The important distinction is between producing a solution and independently evaluating it.

## What the pull request addresses

As of December 14, 2026, the Core pull request was open. This case study describes the [reviewed patch](https://github.com/tokensave-dev/tokensave-core/commit/0e25057666a2e3c4fee69de3fb013a98de9f8596) at that cutoff.

The PR description documents several areas of work:

- Receiver and argument evidence for Java member calls, including calls on unindexed library types.
- Superclass and qualified interface resolution for `super` calls.
- Inherited fields and constants, qualified outer receivers, and local variables inferred from call expressions.
- Scope and visibility rules, including private access between nested declarations within the same top-level declaration.
- Preservation of genuine recursion and local and anonymous class call edges.
- Refreshing call evidence in existing indexes while preserving incremental behavior for body-only edits.

These are related problems, but they are not interchangeable. Correct inheritance traversal does not guarantee correct visibility handling. Correct full indexing does not guarantee correct incremental indexing.

The public PR history documents the evolution of the patch. It does not record every local conversation between the agents, so I cannot attribute every individual discovery to a specific model from that history alone.

## Correctness includes incremental behavior

A semantic index is not simply rebuilt from scratch after every edit. TokenSave also needs to keep its graph consistent as a repository changes.

A method body edit and a declaration change have different implications. Changing a declaration can invalidate call resolution in other files, while a body-only change should not necessarily require resolving every Java call again.

The patch proposes re-resolving Java calls across files when a Java declaration changes, while keeping body-only edits incremental. The first ordinary sync after an upgrade re-extracts every Java file once to refresh older call evidence. A clean-index test alone would miss regressions in that upgrade path.

The PR reports a passing Core test suite and Clippy checks. It also reports reproducing the failures on an earlier CLI build and observing the expected caller edges with a local build that included the patch. Both ordinary synchronization and `sync --force` produced those edges.

These are reported verification results, not an independent benchmark of the agents. They illustrate the kinds of evidence I want to require before accepting a semantic analysis change.

## Reviewing shared infrastructure

TokenSave supports multiple programming languages. A change motivated by Java can affect shared extraction or resolution infrastructure used elsewhere.

This makes review scope particularly important. I want a reviewer to inspect not only the Java-specific behavior, but also the invariants that other language implementations depend on. A fix should be as narrow as its requirements allow, and unrelated changes should be separated when possible.

PR #56 leaves deferred calls in lambdas and method references to [Core issue #55](https://github.com/tokensave-dev/tokensave-core/issues/55). Its description also records that a Python, TypeScript, and JavaScript path-tail change was moved out of the patch.

Keeping these concerns separate makes it easier to understand the intended behavior, evaluate regressions, and isolate failures.

## A review prompt should ask for evidence

A useful independent review prompt is more specific than asking an agent to find bugs:

```text
Review the complete diff against the target branch and the original
requirements. Do not assume the implementation is correct.

Look for incorrect behavior, missing edge cases, regressions in shared
infrastructure, and failures during incremental updates.

For every finding, identify the affected code, explain the violated
invariant, and provide a reproducible example or regression test.

Distinguish confirmed defects from hypotheses. Run relevant tests where
possible and report what you could not verify. Do not modify the code.
```

Providing the reviewer with the original requirements and the actual diff, rather than only the implementer's summary, reduces the risk of carrying the same assumptions into both stages.

A review finding is still a hypothesis until it is supported by evidence. An agent should be allowed to conclude that it found no actionable defects.

## Two models are not a proof of correctness

Different models may approach a problem differently, but they can also share the same incorrect assumptions. Their agreement does not establish that a solution is correct.

There are other costs. A second agent consumes additional tokens and time. It can produce false positives, propose unnecessary refactoring, or introduce defects while fixing a legitimate problem. Repeated review cycles can become counterproductive when the scope continuously expands.

I therefore prefer bounded review iterations, explicit acceptance criteria, reproducible tests, and a final maintainer decision. For high-risk changes, independent human review remains valuable.

The goal is not to maximize the number of agents involved. It is to reduce the likelihood of accepting incorrect software at a reasonable verification cost.

## Measuring the workflow

PR #56 is a useful case study, but it does not establish that two agents outperform one. To answer that question, I would evaluate comparable tasks under three configurations:

- A single agent implementing and reviewing its own change.
- Two independent sessions of the same model.
- Two independent sessions using different models.

Each configuration should start from the same repository state, use the same requirements and acceptance tests, and have a comparable resource budget. Repeated runs would help account for variability.

<table tabindex="0">
  <caption>Proposed metrics for evaluating AI-assisted review</caption>
  <thead><tr><th scope="col">Metric</th><th scope="col">Purpose</th></tr></thead>
  <tbody>
    <tr><th scope="row">Confirmed defects</th><td>Measure actionable findings rather than the number of comments.</td></tr>
    <tr><th scope="row">False-positive findings</th><td>Measure unnecessary investigation and correction effort.</td></tr>
    <tr><th scope="row">Acceptance test results</th><td>Evaluate final functional correctness.</td></tr>
    <tr><th scope="row">Held-out regression tests</th><td>Detect defects missed during implementation and review.</td></tr>
    <tr><th scope="row">Total token consumption</th><td>Account for implementation, review, and repair.</td></tr>
    <tr><th scope="row">Elapsed and maintainer time</th><td>Measure the complete cost of reaching an acceptable change.</td></tr>
  </tbody>
</table>

I would also record the model versions, review iterations, and evidence supporting each accepted finding. Without that information, claims about comparative model effectiveness remain anecdotal.

## Conclusion

Using Claude and Codex together has changed how I approach complex modifications in TokenSave. Instead of treating an agent's implementation as the final result, I treat it as a candidate solution that needs to survive independent inspection and deterministic verification.

The Java call resolution work demonstrates why this matters. Semantic correctness depends on more than producing a plausible graph: it requires respecting receiver types, scope, visibility, and the lifecycle of the index.

I remain responsible for deciding what belongs in the codebase. The agents help me investigate alternatives, find counterexamples, and implement corrections, but they do not replace acceptance criteria or engineering judgment.

The objective is not more generated code. It is more verified software.

## References

- [TokenSave Core PR #56: Java receiver hierarchy resolution](https://github.com/tokensave-dev/tokensave-core/pull/56)
- [TokenSave CLI issue #1437](https://github.com/tokensave-dev/tokensave-cli/issues/1437)
- [TokenSave Core issue #55](https://github.com/tokensave-dev/tokensave-core/issues/55)
- [TokenSave Core](https://github.com/tokensave-dev/tokensave-core)
- [Engineering TokenSave: Semantic Code Analysis]({% post_url 2026-11-29-engineering-tokensave %})
- [Measuring AI Coding Tools: Beyond Token Savings]({% post_url 2026-12-12-measuring-ai-coding-tools %})
