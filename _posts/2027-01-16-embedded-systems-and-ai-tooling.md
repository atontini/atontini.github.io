---
title: "What Embedded Systems Can Teach AI Tool Developers"
description: "Applying resource budgets, bounded execution, explicit failure modes and reproducible testing to the design of AI coding tools."
date: 2027-01-16 08:45:00 +0100
categories: [embedded, ai, software-engineering]
tags: [embedded systems, AI agents, reliability, testing, resource management]
---

Embedded software and AI coding tools appear to occupy very different parts of software engineering. One deals with hardware interfaces, timing constraints and limited resources. The other deals with language models, context windows and probabilistic outputs.

My experience working with embedded software has influenced how I approach the second domain. Many of the questions I encounter while maintaining AI tooling are familiar, even when the underlying technologies are different.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Start with a resource budget

In embedded development, memory and execution time are often explicit design constraints. A function that produces the correct result but consumes more resources than the system can provide is not necessarily a usable implementation.

AI agents have their own budgets: context capacity, inference cost, elapsed time, tool executions and human attention. A tool should be evaluated against the resources that matter to the workload rather than against its output size alone.

A graph query returning a small result can still be expensive if it requires several model requests to interpret or validate. Conversely, a larger result might be justified if it prevents repeated exploration.

The relevant unit is the completed task, not the isolated operation.

## Bound operations that can expand unexpectedly

A transitive dependency walk can visit a substantial portion of a repository. An agent can also repeatedly request information without making progress towards the original objective.

Both problems benefit from explicit limits. For a graph query, the limit might be traversal depth or visited nodes. For an agent, it might be time, cost or tool calls.

A bounded operation needs an observable termination condition. If the limit is reached, the caller should be able to distinguish a complete result from a partial one.

There is an important distinction between bounding the execution of a component and guaranteeing the behavior of an entire model-driven workflow. The former can often be tested deterministically. The latter requires additional evaluation because the model's decisions can vary.

## Make failure states explicit

A hardware communication operation may fail because a device is absent, a response arrives too late or the received data is invalid. Collapsing those outcomes into one generic error makes recovery more difficult.

Code intelligence tools face a similar problem. An empty query result could mean that no matching symbol exists, that the index is outdated or that the relevant construct is unsupported.

Those states should not be indistinguishable to the consumer.

| Condition | Appropriate behavior |
| --- | --- |
| No match | Report a completed query with no results |
| Unsupported construct | Report the known coverage limitation |
| Traversal budget reached | Return partial results with truncation information |
| Stale index detected | Report staleness and provide a recovery path |
| Storage failure | Return an actionable error |

These are proposed interface requirements. The exact representation depends on the system and the guarantees it can provide.

## Test the boundaries between components

An embedded component may work in isolation while failing when connected to the rest of the system. Integration tests and hardware-in-the-loop tests help expose assumptions about timing, data formats and state transitions.

For AI tools, a similar separation is useful. Parser fixtures can verify extraction. Graph tests can verify relationships. Protocol tests can verify tool schemas and responses. End-to-end agent evaluations can then investigate whether those capabilities improve task completion.

A successful graph query does not prove that a language model will use its result correctly. Likewise, a successful agent demonstration does not prove that the extraction engine behaves correctly on all supported inputs.

Each test level establishes a different property.

## Prefer recoverable behavior

When a subsystem cannot provide a reliable answer, the surrounding application needs to decide whether to retry, use an alternative or stop.

For a coding agent, conventional file inspection can be a reasonable fallback when a graph query lacks the required information. The fallback should remain observable so that benchmarks do not incorrectly attribute success to structured retrieval.

A retry policy also needs a limit. Repeating an operation indefinitely can exhaust resources without improving the outcome.

The objective is not to hide failures. It is to preserve useful behavior while providing enough information to diagnose them.

## Conclusion

The constraints of embedded development encourage explicit reasoning about resources, states and failure modes. AI tooling benefits from the same discipline, even though its model-driven components cannot be treated as deterministic firmware.

For me, the connection is not that every technique transfers directly. It is that the questions remain useful: what guarantees does the component provide, what happens when those guarantees cannot be met and how can the complete system be evaluated?

## References

- [The Rust Embedded Book](https://docs.rust-embedded.org/book/)
- [TokenSave CLI](https://github.com/tokensave-dev/tokensave-cli)
- [Model Context Protocol](https://modelcontextprotocol.io/)
