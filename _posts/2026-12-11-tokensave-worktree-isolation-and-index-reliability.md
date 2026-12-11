---
title: "TokenSave: Worktree Isolation and Index Repair"
description: "How TokenSave's release candidates split the engine from the CLI, isolate worktree indexes, and handle incomplete results, plus the fixes merged since the latest candidate."
date: 2026-12-11 20:09:00 +0100
categories: [rust, open-source, ai]
tags: [TokenSave, Rust, MCP, code analysis]
---

In my [previous article]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %}), I described how I added per-hop build scoping and made release candidates an explicit choice in `tokensave upgrade`. The candidates are now public. They exposed a related question for code navigation. When an agent queries an index, which checkout did the answer come from, and was the index complete enough for the answer to be useful?

This article covers the December 10, 2026 release candidate and follow-up work merged through December 11. The new major line is still in prerelease at that cutoff. The December 5 stable release remains the default. The December 10 candidate has GitHub archives and checksums for Linux and macOS, with a signed Windows archive still pending. [Candidate release](https://github.com/tokensave-dev/tokensave-cli/releases/tag/v8.0.0-rc.5), [stable release](https://github.com/tokensave-dev/tokensave-cli/releases/tag/v7.19.1), [release PR](https://github.com/tokensave-dev/tokensave-cli/pull/1406).

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Sharing the engine and the server

I integrated the separately published `tokensave-core` crate into the CLI, then moved the MCP server and agent hook decisions into `tokensave-mcp`. Core owns parsing, indexing, storage, and graph queries. The MCP crate owns tool schemas, request handling, and server startup. The CLI still owns installation and packaging, and supplies host services such as release checks and monitoring. A host that supplies no services gets an offline default. Native plugins can link the same engine and tool handlers, and the CLI re-exports the moved modules under their previous library paths. The crate split adds a release dependency: the CLI needs its pinned Core and MCP versions published before its own package can build from the registry. [Core integration](https://github.com/tokensave-dev/tokensave-cli/pull/1318), [MCP extraction](https://github.com/tokensave-dev/tokensave-cli/pull/1345), [shared server startup](https://github.com/tokensave-dev/tokensave-cli/pull/1364).

<figure>
  <img src="{{ '/assets/tokensave-crate-dependencies.png' | relative_url }}" width="520" height="339" alt="The TokenSave CLI links both crates. Native plugins link tokensave-mcp, which in turn links tokensave-core.">
  <figcaption>Crate dependencies after the split. Each arrow points from a component to a crate it links.</figcaption>
</figure>

<figure>
  <img src="{{ '/assets/tokensave-query-flow.png' | relative_url }}" width="340" height="387" alt="A coding agent calls tokensave_search. The MCP crate resolves the project and query scope, then Core searches that checkout's SQLite index.">
  <figcaption>A search request crosses the MCP boundary before Core queries the checkout index. The MCP handler returns the results to the agent.</figcaption>
</figure>

For the first Core integration, I opened one index created by the previous stable line and compared fixed `tokensave_search` and `tokensave_context` queries. Their outputs were byte-identical, and the schema version and full-index timestamp stayed the same. That check established compatibility for one fixture. The December 10 candidate also keeps the database schema of the December 5 afternoon candidate, so it can reuse those prerelease indexes. Extractor changes can still require re-extracting files to populate new edges. [Compatibility check](https://github.com/tokensave-dev/tokensave-cli/pull/1318), [tagged changelog](https://github.com/tokensave-dev/tokensave-cli/blob/18d90ca92efa4959a4b611caaf8f67b479198bfb/CHANGELOG.md).

## Keeping queries in the right checkout

A linked Git worktree shares the repository’s common directory with its main checkout, but it can have a different commit and different files. If that linked worktree sits inside the main checkout, walking up the directory tree can find an index that describes the wrong working tree. In the December 10 candidate, Core’s ordinary project discovery treats an unindexed linked worktree as uninitialized. With automatic initialization enabled, the CLI indexes the worktree root itself. A separate index takes space and has its own sync cost. [Worktree discovery PR](https://github.com/tokensave-dev/tokensave-core/pull/42), [tagged indexing guide](https://github.com/tokensave-dev/tokensave-cli/blob/18d90ca92efa4959a4b611caaf8f67b479198bfb/docs/guide/INDEXING.md).

If you intend to query the main checkout’s index from an uninitialized worktree, merge `"share_with_worktrees": true` into the indexed checkout’s `.tokensave/config.json`. A borrowed answer still identifies its source, and `strict_tree` can still refuse it. The published candidate has a remaining gap in implicit MCP startup for external worktrees. I cover the merged fix below. [Worktree sharing policy](https://github.com/tokensave-dev/tokensave-core/pull/42), [MCP startup follow-up](https://github.com/tokensave-dev/tokensave-mcp/pull/35).

## Giving index state a place in the answer

An empty result can mean a symbol is absent or that the index has yet to catch up. After a large branch switch, the automatic MCP sync can refuse to process the change set because it exceeds the configured file limit. I kept that limit and made `post-checkout` request the same background hook sync as `post-commit` for an already-initialized project. If another hook sync owns the writer slot, the new event can leave a request for another pass. When automatic sync refuses a large change set, tools report incomplete coverage and status includes the number of unindexed changes. If another process is already building or syncing the index, query results carry a separate `index_building` marker. Those states give an agent evidence about whether to wait, sync, or use native search. [Branch-switch sync PR](https://github.com/tokensave-dev/tokensave-cli/pull/1339), [building-index reporting](https://github.com/tokensave-dev/tokensave-cli/pull/1396).

The candidate also makes a type a practical starting point for `tokensave_callees`. Asking about a C# `partial` type or a Rust type with several `impl` blocks can aggregate calls made by its members across files. The query follows `reopens` edges to find related declarations, lists each external callee once, and names the members that call or reach it. It reports when the member limit cuts the aggregation short. Existing Rust indexes need a fresh extraction to populate the new `impl` edges. Run `tokensave sync -f` on the candidate if you want to populate them immediately. [Callee aggregation rollout](https://github.com/tokensave-dev/tokensave-cli/pull/1396), [tagged graph tool guide](https://github.com/tokensave-dev/tokensave-cli/blob/18d90ca92efa4959a4b611caaf8f67b479198bfb/docs/guide/MCP-TOOLS.md#call-graph--impact).

## Keeping SQLite’s locks intact

Several MCP servers can account for tool calls in the same `~/.tokensave/global.db`. On POSIX, closing a file descriptor can release that process’s advisory locks on the same inode, even when SQLite acquired the locks through another descriptor. TokenSave’s write-ahead log preflight was opening and closing a separate descriptor to read the main database header. Under concurrent use, that could release the locks on the server’s existing connection and leave the processes writing without coordinating. [Core lock fix](https://github.com/tokensave-dev/tokensave-core/pull/24), [December 7 candidate](https://github.com/tokensave-dev/tokensave-cli/releases/tag/v8.0.0-rc.4).

I changed Core to reuse a retained descriptor for those reads. The Linux regression checks that preflight leaves SQLite’s advisory locks in place and the connection can still write afterward. In MCP I also changed the accounting task to share the server’s registry connection when available. That avoids opening another connection and running its preflight for each tool call. Keeping the descriptor open fixes the lock lifetime issue independently of connection reuse. Both changes carry forward into the December 10 candidate. [Core regression](https://github.com/tokensave-dev/tokensave-core/pull/24), [MCP connection reuse](https://github.com/tokensave-dev/tokensave-mcp/pull/17).

## Keeping agent integrations usable

In a live Kilo session, the provider rejected the whole tool request because two of the published tool input schemas used top-level combinators. I removed those combinators from `tokensave_context` and `tokensave_read`. Their handlers still check the argument rules, including the requirement for a range in line mode. The follow-up run accepted the tool list and used TokenSave for a navigation prompt. That was a compatibility check with one Kilo setup. It gives no general measure of how often models choose graph tools. [Schema fix](https://github.com/tokensave-dev/tokensave-mcp/pull/19), [Kilo validation](https://github.com/tokensave-dev/tokensave-cli/pull/1384).

Kilo also gets a managed plugin that relays native `grep`, `glob`, and `bash` calls to the shared search hook and lets them run if the TokenSave executable cannot start. Claude Code gets a `SessionStart` hook that restores retrieval guidance at startup, after `/clear`, on resume, and after compaction. Its guidance includes the standalone CLI when MCP is unavailable. In Pi, [@ilteoood](https://github.com/ilteoood) added retrieval guidance alongside Pi’s own tool rules, using the tool names the session actually declares. These changes apply at different points in an agent session, and all three are in the December 10 candidate. [Kilo plugin](https://github.com/tokensave-dev/tokensave-cli/pull/1393), [Claude session restoration](https://github.com/tokensave-dev/tokensave-cli/pull/1403), [Pi guidance](https://github.com/tokensave-dev/tokensave-cli/pull/1399), [Pi follow-up](https://github.com/tokensave-dev/tokensave-cli/pull/1400).

## Merged since the latest candidate

The following changes were merged by December 11 and are absent from the December 10 candidate. The Core and MCP fixes still need published dependency versions and a CLI build that pins them. [CLI changes since the candidate](https://github.com/tokensave-dev/tokensave-cli/compare/v8.0.0-rc.5...3b5fd1f4514b758519d4ff4f8f4a36c82330dbdb), [Core changes](https://github.com/tokensave-dev/tokensave-core/compare/v0.1.8...7ffd2cb8c2fbe5974be8dbab18bec34fd9dee01b), [MCP changes](https://github.com/tokensave-dev/tokensave-mcp/compare/v0.2.5...6749a03d4e12e94f48a1ccc1b6cbdd5d3a142095).

**MCP startup follows the worktree policy.** I removed two implicit routes to the wrong index. Startup now checks the sharing setting before borrowing the main checkout’s index, and the single-project registry shortcut is skipped when the server starts inside a Git checkout. An explicit `graph_root` can still select another project. For opted-in sharing, the server maps the search scope back into the indexed checkout and reports that it borrowed the index. The Linux stdio tests cover nested and external worktrees, including detached checkouts. [MCP startup PR](https://github.com/tokensave-dev/tokensave-mcp/pull/35).

**Initialization preserves the target’s settings and ownership.** A seeded worktree keeps its own configuration when one exists, so its exclusions and branch-tracking settings still apply during the sync after seeding. Sync and initialization now stage the owner PID before publishing their lockfiles. If a process stops before publication, it leaves no active lock. If it stops afterward, the published record has a PID for recovery. Initialization also rechecks ownership before replacing a stale lock, so a process cannot remove a new owner based on an old observation. Staging adds a small file write during lock acquisition. [Initialization policy PR](https://github.com/tokensave-dev/tokensave-core/pull/49), [sync lock PR](https://github.com/tokensave-dev/tokensave-core/pull/48).

**Ambiguous call records stay tied to their callers.** As [@paulvno](https://github.com/paulvno) reported, removing a caller could leave an ambiguity record that survived both incremental sync and a full rebuild. I added per-file cleanup to the graph deletion transaction, made a full index clear remove those records, and moved insertion after the caller and file are stored. On a build with the fix, a forced sync can recover an affected index. The PR reports a successful recovery from a published Linux candidate database using a locally patched CLI. [Ambiguous-call repair PR](https://github.com/tokensave-dev/tokensave-core/pull/47).

**Managed Git hooks can find a moved executable.** The current candidate’s hooks use the path recorded at installation. The merged CLI change looks for an absolute executable on Git’s `PATH` first and keeps the recorded path as a fallback. That lets an existing hook follow a package-manager move when Git can see the new binary, while retaining the fallback for restricted environments. Reinstalling with a build that contains the fix refreshes the managed hook blocks. The PR verified relocation and restricted `PATH` on Linux. Windows execution was still pending at the cutoff. [Portable Git hooks PR](https://github.com/tokensave-dev/tokensave-cli/pull/1407), [pinned unreleased changelog](https://github.com/tokensave-dev/tokensave-cli/blob/3b5fd1f4514b758519d4ff4f8f4a36c82330dbdb/CHANGELOG.md#unreleased).
