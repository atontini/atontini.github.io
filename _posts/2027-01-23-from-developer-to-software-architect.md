---
title: "From Software Developer to Software Architect"
description: "A personal reflection on developing architectural judgment through technical decisions, system constraints, documentation and responsibility."
date: 2027-01-23 08:45:00 +0100
categories: [architecture, software-engineering, career]
tags: [software architecture, technical leadership, career, decision making]
---

Much of my work as a software engineer involves solving concrete problems. A feature needs implementation, a regression needs investigation or a component needs to communicate with another part of a system.

Over time, I have become increasingly interested in the decisions that determine how those problems can be solved. Why does a component own a particular responsibility? Which assumptions are shared across the system? What happens when a requirement changes?

I see developing architectural judgment as a continuation of software engineering rather than a departure from it. I am still developing that judgment, and this article describes the practices I want to strengthen.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Understand the constraints before selecting a design

It is tempting to begin an architectural discussion with technologies or patterns. A modular architecture, a message queue or a separate service can sound like an improvement before the actual constraints are understood.

The first questions should concern the system: what must it do, what resources are available, what failures are acceptable and how is it expected to evolve?

Embedded software makes some of those constraints particularly visible. Memory, timing and hardware interfaces can influence decisions that might otherwise appear interchangeable.

The same reasoning applies to ordinary applications. Deployment requirements, compatibility, security and the team's ability to maintain a component are architectural inputs.

## Make dependencies intentional

While maintaining TokenSave, I have been involved in the transition from a single-crate layout towards a separate code intelligence engine. That provides a practical example of a decision with consequences beyond the immediate implementation.

A separate component needs a meaningful public contract. Its consumers need compatible versions and predictable behavior. Tests must exercise that contract rather than only the internals of the component.

I want to evaluate such decisions by the dependencies they eliminate or introduce. If the separation merely moves tightly coupled code into different packages, it may increase coordination costs without improving maintainability.

The objective is not to maximize modularity. It is to make the necessary changes easier to implement safely.

## Record the reasoning behind decisions

Code describes the current implementation but does not always explain why alternatives were rejected.

A short architecture decision record can preserve the context needed to revisit a choice later. I find the following structure useful as a starting point:

```text
Title: Describe the decision
Status: Proposed / Accepted / Superseded
Context: Constraints and requirements
Decision: Selected approach
Alternatives: Other considered approaches
Consequences: Benefits, costs and remaining risks
Review: Conditions that would justify reconsideration
```

The last field is particularly important. A design may be appropriate under the current workload and become inappropriate when the workload changes. Recording the conditions makes it possible to distinguish a justified decision from an assumption that is no longer valid.

## Develop judgment through verification

A design discussion can establish plausible trade-offs, but experiments are often necessary to understand their significance.

A proposed concurrency mechanism can be tested under contention. A new storage layer can be evaluated against representative queries. An agent integration can be compared against realistic baselines with correctness held as a primary requirement.

The experiment should be chosen to distinguish between competing explanations. Measuring an isolated microbenchmark is insufficient if the decision concerns end-to-end behavior.

Architectural work therefore benefits from maintaining a close relationship with implementation and testing.

## Communicate decisions in terms of consequences

Technical discussions become more useful when alternatives are described through their effects rather than their names.

Instead of arguing that one pattern is generally better than another, I want to explain which changes become easier, which failures become more likely and what the team will need to operate.

A decision that improves performance may introduce a more complicated release process. A decision that simplifies integration may reduce flexibility for future consumers.

Those consequences should be understandable to colleagues who are responsible for different parts of the system. Agreement about terminology is helpful, but agreement about requirements and risks matters more.

## Conclusion

My objective is to become a more complete engineer by developing the ability to reason about systems beyond individual changes. That involves understanding constraints, managing dependencies, documenting decisions and evaluating outcomes.

I do not see software architecture as a title that automatically provides those abilities. They develop through practice and through responsibility for decisions whose consequences extend beyond the initial implementation.

For now, maintaining open-source software and working on embedded systems provide opportunities to develop that perspective while remaining close to the code.

## References

- [Architecture Decision Records](https://adr.github.io/)
- [TokenSave Core](https://github.com/tokensave-dev/tokensave-core)
