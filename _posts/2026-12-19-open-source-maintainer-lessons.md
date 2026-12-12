---
title: "What Maintaining an Open-Source Rust Project Has Taught Me"
description: "Lessons from maintaining TokenSave, including architectural boundaries, release engineering, community feedback and technical responsibility."
date: 2026-12-19 08:45:00 +0100
categories: [rust, open-source, software-engineering]
tags: [TokenSave, Rust, maintenance, architecture, release engineering]
---

When I contribute to an existing project, the scope of my work is usually defined by a specific problem. Maintaining a project changes that perspective. A contribution may solve the immediate problem while creating obligations that last much longer than the pull request.

Working on [TokenSave](https://github.com/tokensave-dev/tokensave-cli) has made those obligations increasingly visible to me. The project combines source extraction, graph queries, agent integrations and cross-platform distribution. Each area has different failure modes, yet users experience them as a single product.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## A feature is also a maintenance commitment

Adding support for a new language involves more than selecting a parser. The extractor must preserve source coordinates, represent symbols consistently and handle incomplete input. Changes to the grammar can invalidate assumptions that were correct when the integration was introduced.

In my [article about scoped graphs and safer upgrades]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %}), I described how Vue extraction reused ranges in the original source file. That decision reduced the need for a separate coordinate translation mechanism. It also kept Vue symbols compatible with the expectations of the existing navigation tools.

I increasingly evaluate features by asking which invariants they introduce and who will be responsible for preserving them. A smaller implementation that reuses a reliable contract can be more valuable than a larger implementation with more capabilities.

## Architecture becomes a coordination problem

The transition towards TokenSave 8 separates the code intelligence engine into [TokenSave Core](https://github.com/tokensave-dev/tokensave-core). A separate crate makes the boundary between the engine and its consumers more explicit. It also creates a dependency relationship that must be maintained through versioning, compatibility checks and coordinated releases.

Splitting a repository is not sufficient to establish a useful architecture. If every change to an integration requires modifications across several components, the logical boundary remains weak regardless of the directory structure.

I want the engine to own the semantics of extracted information and graph queries. The integration layer should own decisions about exposing those capabilities to an agent. This separation allows experiments with retrieval strategies without requiring the engine to understand the behavior of every supported model.

## A release is more than a successful build

A particularly useful lesson came from the packaged libsql failure I discussed in my previous article. A workspace build contained a vendored correction that the published crate did not inherit. The resulting executable could report successful indexing and then crash during teardown on Windows.

The failure illustrates why release validation must exercise the distribution mechanism itself. A source build, an installed crate and a downloaded binary are distinct artifacts even when they originate from the same commit.

For a release candidate, I want evidence about installation, upgrades, initialization, representative queries and shutdown. Integrity verification and backward compatibility deserve their own checks. A failure in one platform's distribution path should remain visible rather than being hidden behind the success of the other platforms.

## Feedback is part of the development process

External feedback on TokenSave's evaluation methodology challenged the relationship between context reduction and actual task completion. A tool can return fewer tokens while making an agent less effective if the returned information is incomplete or expensive to obtain.

The useful response is to make the experiment more representative. That means preserving native search tools in the baseline, accounting for integration overhead and evaluating correctness independently of token usage.

Community contributions also expose assumptions about platforms, languages and workflows that are difficult for a single maintainer to discover. An issue report with a reproducible failure can be as valuable as a new feature.

## Managing work without confusing activity with progress

AI coding agents make it easier to investigate several changes in parallel. They do not remove the need to decide which changes belong together or whether the resulting implementation meets the project's requirements.

I prefer pull requests with a clear objective, explicit regression coverage and a limited review scope. When an investigation uncovers an unrelated problem, I can record it separately instead of expanding the original change indefinitely. The important distinction is whether the additional work is necessary to complete the original objective.

The same principle applies to the roadmap. The number of open issues or merged pull requests tells me relatively little about whether the project is becoming more reliable.

## Conclusion

Maintaining TokenSave has shifted my attention from implementing isolated functionality towards preserving the behavior of a complete system. Architecture, documentation, release engineering and community feedback are not secondary activities. They are part of the engineering work that makes the implementation usable over time.

I still enjoy solving individual technical problems. The difference is that I now spend more time considering what happens after the solution is merged.

## References

- [TokenSave CLI](https://github.com/tokensave-dev/tokensave-cli)
- [TokenSave Core](https://github.com/tokensave-dev/tokensave-core)
- [TokenSave: Scoped Graphs and Safer Upgrades]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %})
