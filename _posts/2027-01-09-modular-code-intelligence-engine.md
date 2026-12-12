---
title: "Designing a Modular Code Intelligence Engine"
description: "Architectural considerations for separating source extraction, graph storage, query semantics and AI agent integrations in TokenSave."
date: 2027-01-09 08:45:00 +0100
categories: [rust, architecture, open-source]
tags: [TokenSave, Rust, architecture, code analysis, graph databases]
---

A code intelligence system has to solve several problems that are related but not identical. It must understand source files, preserve information about their structure, represent relationships and provide useful queries to its consumers.

The transition towards TokenSave 8 introduced a separate [core engine](https://github.com/tokensave-dev/tokensave-core). That transition made me think about which responsibilities belong in a reusable engine and which should remain in its integrations. The architecture described here is a set of design principles, not a claim that every boundary has already been implemented.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Separate the representation from the consumer

A coding agent is one possible consumer of a code intelligence engine. A command-line utility, an editor extension or a static analysis application might need similar information while exposing it differently.

The engine should not need to know how a particular model selects tools or how an agent formats a response. Those decisions change independently of the semantics of a source graph.

I would describe the logical architecture as follows:

```text
CLI / editor / MCP integration
              |
          Query API
              |
       Graph and storage
              |
     Language extraction
              |
          Source files
```

This is a conceptual view of dependencies. It does not imply that each layer requires a separate process, repository or crate.

## Preserve source identity

A graph is only useful for navigation if its results can be mapped to the original source. File paths, symbol identity and source ranges are therefore part of the engine's contract rather than incidental extraction details.

Consider a component containing several script blocks. A parser could process each block independently, but the extracted positions would then need translation into the original file. Reusing the original source ranges can avoid a separate translation mechanism, as I described in my [article about scoped graphs and safer upgrades]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %}).

The same consideration applies to symbol identity. Two functions with the same short name may belong to different modules or scopes. A stable identity scheme must distinguish them without pretending that every language has identical resolution rules.

## Model uncertainty explicitly

Syntax extraction does not establish every semantic relationship. Dynamic dispatch, conditional compilation, generated code and external build metadata can all affect which relationships are valid.

A useful query interface should communicate the limits of its results. A graph walk that reaches its node budget should report truncation. An unsupported language construct should not silently become evidence that a relationship does not exist.

Build-aware queries add another dimension. A source set may constrain which files participate in a traversal. Filtering only the final results is insufficient if an intermediate path crosses an excluded file.

These rules belong in the query layer because every consumer should receive consistent semantics.

## Treat storage as a contract

An index can be rebuilt from source, but rebuilding has a cost. Storage compatibility should therefore depend on the actual schema and its invariants rather than on the version number of the application alone.

The previous TokenSave upgrade work illustrates this distinction: an application version change need not force a full reindex when the stored representation remains compatible.

Incremental updates introduce another constraint. A query should not accidentally combine incompatible generations of source information. Transaction boundaries and snapshot semantics deserve explicit design and regression coverage.

A storage abstraction is useful if it preserves these semantics. Merely wrapping database calls in a trait does not make different storage implementations equivalent.

## Keep integration policy outside the engine

MCP tools need descriptions, argument schemas and response formats. Their design affects token overhead and how agents choose between structured queries and ordinary file searches.

These are important concerns, but they are not the same concerns as parsing Rust or resolving an indexed graph relationship.

Keeping tool selection policy outside the engine allows experiments with smaller tool sets, deferred discovery and task-specific routing without changing the underlying query implementation.

I would evaluate those experiments using paired agent benchmarks, while evaluating the engine itself using deterministic fixtures and performance tests.

## Conclusion

Modularity is useful when it separates responsibilities that change for different reasons. In a code intelligence system, language extraction, graph semantics, storage compatibility and agent interaction have distinct requirements.

A successful boundary makes those requirements easier to test and evolve. It should reduce the number of assumptions that one component needs to make about another, rather than simply increasing the number of packages in a workspace.

## References

- [TokenSave Core](https://github.com/tokensave-dev/tokensave-core)
- [TokenSave CLI](https://github.com/tokensave-dev/tokensave-cli)
- [Tree-sitter](https://tree-sitter.github.io/tree-sitter/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
