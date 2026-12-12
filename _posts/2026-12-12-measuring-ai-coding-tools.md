---
title: "Measuring AI Coding Tools: Beyond Token Savings"
description: "My experience evaluating AI coding tools through realistic baselines, token accounting, semantic code retrieval, reproducible benchmarks, and answer correctness."
date: 2026-12-12 21:00:00 +0100
categories: [rust, open-source, ai]
tags: [TokenSave, Rust, MCP, benchmarking, LLM, code analysis]
---

In my [previous article]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %}), I described my work on TokenSave, including scoped graph traversal, concurrent startup, and the transition towards the next major release.

While working on the 8.0.0 release candidates, I started investigating another aspect of the project: how to measure whether structured code retrieval actually improves the performance of AI coding agents.

The original premise behind [TokenSave](https://github.com/tokensave-dev/tokensave-cli) is that providing structured information about a codebase can reduce unnecessary repository exploration. However, reducing the amount of source code retrieved by an agent does not necessarily mean reducing its overall resource consumption or improving the quality of its work.

This article explores how I approach that distinction and what I believe a meaningful evaluation of AI coding tools should measure.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Token consumption is not the final objective

Token consumption is an attractive metric because it is quantifiable and directly related to the operating costs of many language models.

However, reducing token consumption does not necessarily improve engineering productivity.

Consider two hypothetical approaches to answering a question about a codebase.

<table tabindex="0">
  <caption>Comparison of two hypothetical AI coding approaches</caption>
  <thead>
    <tr>
      <th scope="col">Metric</th>
      <th scope="col">Approach A</th>
      <th scope="col">Approach B</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Input tokens</th>
      <td>10,000</td>
      <td>3,000</td>
    </tr>
    <tr>
      <th scope="row">Output tokens</th>
      <td>1,000</td>
      <td>1,000</td>
    </tr>
    <tr>
      <th scope="row">Initial answer</th>
      <td>Correct</td>
      <td>Incorrect</td>
    </tr>
    <tr>
      <th scope="row">Additional attempts</th>
      <td>0</td>
      <td>2</td>
    </tr>
  </tbody>
</table>

Approach B consumes fewer tokens during the initial request. However, the comparison changes once we account for additional requests, incorrect assumptions, and the time required to verify the result.

An incorrect answer is not an efficient answer simply because it was cheaper to generate.

This becomes particularly important when an agent is responsible for modifying software. An incorrect understanding of the relationships between components can lead to changes outside the intended scope, incomplete fixes, or regressions.

I therefore consider token consumption an optimization metric rather than the primary objective. Correctness remains the first constraint.

## Accounting for the entire interaction

The [Model Context Protocol](https://modelcontextprotocol.io/) provides a standardized mechanism for connecting language models to external tools and data sources.

In TokenSave, these integrations allow an agent to retrieve information about symbols, dependencies, references, and relationships within a codebase.

However, exposing these capabilities introduces overhead.

Depending on the agent implementation, tool-related context can include:

- Tool names and descriptions.
- Input and output schemas.
- Instructions for selecting tools.
- Tool arguments and responses.
- Previously executed operations.
- Intermediate results retained in the conversation.

A retrieval system can reduce the amount of source code included in the context while increasing the amount of information required to describe its own capabilities.

A simplified representation of total token consumption is:

```text
Total tokens =
    system instructions
  + tool definitions
  + conversation history
  + retrieved context
  + generated output
  + additional attempts
```

This is a conceptual representation rather than an exact provider-specific accounting formula. Prompt caching, context compression, tool discovery, and reasoning token accounting can affect the actual consumption and cost.

The important distinction is between measuring the amount of data returned by a retrieval tool and measuring the complete interaction in which that tool participates.

Optimizing the former does not guarantee an improvement in the latter.

## Choosing a realistic baseline

The baseline determines what a benchmark result actually means.

Consider a comparison between semantic code retrieval and an approach that includes every source file in a repository within the model's context.

For a sufficiently large repository, selective retrieval can demonstrate substantial reductions in context size.

However, modern coding agents do not generally need to load an entire repository to answer a question about its implementation.

They already have access to conventional mechanisms such as:

- Text and regular expression searches.
- Selective file reading.
- Directory exploration.
- Symbol navigation.
- Language server integrations.
- Context compression.

A benchmark against the theoretical size of an entire repository can describe the difference between full-context and selective-context approaches. It cannot, on its own, establish how much a retrieval tool improves an existing coding agent.

For that purpose, the baseline should be the agent's ordinary workflow without the additional integration.

This also means preserving the agent's native tools in both configurations. Disabling conventional search mechanisms in one configuration would introduce an artificial disadvantage.

The objective is to measure the incremental value of the additional tool under realistic conditions.

## Learning from external evaluations

One of the advantages of maintaining an open-source project is that other developers can evaluate it independently.

Recent feedback on TokenSave raised questions about tool definition overhead, answer correctness, and the relationship between theoretical context reductions and actual token consumption.

These observations highlighted a limitation in evaluating retrieval systems primarily through the amount of source code they avoid returning.

A graph query can retrieve a small set of relevant symbols, but the agent still needs to interpret those results, determine whether additional information is necessary, and produce a correct answer.

If the graph does not contain a relationship required by the task, the agent may need to fall back to conventional exploration. If it incorrectly assumes that the retrieved information is complete, it may produce an inaccurate result instead.

These are different failure modes, and a benchmark needs to distinguish between them.

The feedback also reinforced a familiar software engineering principle: optimizing an individual component does not necessarily optimize the complete system.

Rather than treating external criticism as something to defend against, I want to use it to identify where the architecture and evaluation methodology need improvement.

## Designing controlled experiments

A useful starting point is an A/B experiment in which the same agent executes the same task with and without TokenSave.

<table tabindex="0">
  <caption>Controlled A/B experiment configuration</caption>
  <thead>
    <tr>
      <th scope="col">Variable</th>
      <th scope="col">Baseline</th>
      <th scope="col">Experimental</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Repository</th>
      <td>Same</td>
      <td>Same</td>
    </tr>
    <tr>
      <th scope="row">Commit SHA</th>
      <td>Same</td>
      <td>Same</td>
    </tr>
    <tr>
      <th scope="row">Language model</th>
      <td>Same</td>
      <td>Same</td>
    </tr>
    <tr>
      <th scope="row">Reasoning configuration</th>
      <td>Same</td>
      <td>Same</td>
    </tr>
    <tr>
      <th scope="row">Agent version</th>
      <td>Same</td>
      <td>Same</td>
    </tr>
    <tr>
      <th scope="row">Task prompt</th>
      <td>Same</td>
      <td>Same</td>
    </tr>
    <tr>
      <th scope="row">Native tools</th>
      <td>Enabled</td>
      <td>Enabled</td>
    </tr>
    <tr>
      <th scope="row">TokenSave integration</th>
      <td>Disabled</td>
      <td>Enabled</td>
    </tr>
  </tbody>
</table>

Both configurations should start from independent sessions to avoid transferring information from one execution to another.

The experiment should also record the state of the repository index, available tools, caching conditions, execution limits, and model configuration.

Language models can produce different results when presented with the same task. A single execution is therefore insufficient to characterize the behavior of either configuration.

Repeated executions can help distinguish systematic improvements from ordinary model variability.

For larger experiments, I would also randomize the execution order and keep the evaluation criteria independent of the configuration being tested.

The purpose is to isolate the effect of the additional integration as much as possible.

## Selecting representative engineering tasks

A code intelligence tool should be evaluated using tasks that reflect actual software development activities.

I would divide the evaluation into several categories.

<table tabindex="0">
  <caption>Representative engineering tasks and expected outcomes</caption>
  <thead>
    <tr>
      <th scope="col">Task</th>
      <th scope="col">Expected outcome</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Symbol discovery</th>
      <td>Locate the correct implementation</td>
    </tr>
    <tr>
      <th scope="row">Dependency analysis</th>
      <td>Identify relevant relationships</td>
    </tr>
    <tr>
      <th scope="row">Impact analysis</th>
      <td>Determine which components may be affected</td>
    </tr>
    <tr>
      <th scope="row">Architecture exploration</th>
      <td>Explain interactions between subsystems</td>
    </tr>
    <tr>
      <th scope="row">Bug investigation</th>
      <td>Identify the underlying cause of a failure</td>
    </tr>
    <tr>
      <th scope="row">Code modification</th>
      <td>Implement a change without introducing regressions</td>
    </tr>
  </tbody>
</table>

Each category exercises different capabilities.

A simple identifier lookup may be handled efficiently by conventional text search. Understanding a dependency chain across multiple modules may benefit from graph traversal.

Similarly, locating a function does not require the same reasoning capabilities as determining whether changing that function affects a particular build configuration.

This distinction is relevant to the scoped graph traversal I described in my [previous article]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %}).

A benchmark that exclusively measures identifier discovery may reveal little about the value of build-aware dependency analysis. Conversely, a benchmark consisting entirely of complex graph queries may overrepresent the strengths of a graph-based retrieval system.

The task distribution should represent the intended workload rather than the capabilities a tool is designed to demonstrate.

## Evaluating correctness

Correctness is comparatively straightforward to measure when a task has a deterministic expected outcome.

For example, a symbol discovery task can specify the expected file and symbol. A dependency analysis task can specify relationships that must be identified.

Code modifications require a more comprehensive evaluation.

A successful compilation is useful, but it does not establish that the implementation satisfies the requirements or preserves existing behavior.

For these tasks, the evaluation should include relevant automated tests, regression checks, and inspection of the resulting modifications.

Architectural questions introduce another complication because multiple explanations may be technically correct.

For these cases, I would define a set of independently verifiable findings before executing the experiment. An answer can then be evaluated against the relevant implementation rather than against its writing style or similarity to a reference answer.

The evaluation should distinguish between:

- Correct and complete results.
- Correct but incomplete results.
- Unsupported claims.
- Incorrect results.
- Tasks that could not be completed.

This makes it possible to investigate whether a retrieval strategy improves the agent's understanding or merely changes how it presents information.

## Measuring the cost of successful tasks

Token consumption alone does not capture the complete cost of using an AI coding agent.

I consider the following metrics complementary.

<table tabindex="0">
  <caption>Metrics for evaluating AI coding agents</caption>
  <thead>
    <tr>
      <th scope="col">Metric</th>
      <th scope="col">Purpose</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Task success rate</th>
      <td>Measure correctness across executions</td>
    </tr>
    <tr>
      <th scope="row">Input tokens</th>
      <td>Measure context consumption</td>
    </tr>
    <tr>
      <th scope="row">Output tokens</th>
      <td>Measure generated content</td>
    </tr>
    <tr>
      <th scope="row">Reasoning tokens</th>
      <td>Measure reasoning consumption when reported</td>
    </tr>
    <tr>
      <th scope="row">Execution time</th>
      <td>Measure time required to complete the task</td>
    </tr>
    <tr>
      <th scope="row">Tool calls</th>
      <td>Measure the number of external operations</td>
    </tr>
    <tr>
      <th scope="row">Financial cost</th>
      <td>Measure actual inference expenditure</td>
    </tr>
    <tr>
      <th scope="row">Human intervention</th>
      <td>Measure required manual supervision</td>
    </tr>
    <tr>
      <th scope="row">Regression rate</th>
      <td>Measure unintended consequences</td>
    </tr>
  </tbody>
</table>

One useful aggregate metric is the cost per successfully completed task.

```text
Cost per successful task =
    total cost of all attempts / successful tasks
```

The denominator must be greater than zero. When no task succeeds, the metric is undefined and the failure rate should be reported explicitly.

Unlike the cost of an individual request, this metric accounts for unsuccessful executions.

For example, a cheaper model or retrieval strategy may require several attempts to produce an acceptable result. A more expensive configuration may complete the same task correctly on its first attempt.

The appropriate comparison depends on their accumulated cost, success rate, and execution time.

For subscription-based services, exact per-request financial costs may not be available. In those cases, token consumption and execution time can still be reported without inventing a monetary estimate.

## Separating indexing from query execution

Code intelligence systems introduce an additional distinction between preparing information and retrieving it.

TokenSave builds a structured representation of a repository before an agent can query its relationships.

The cost of constructing that representation should not be ignored.

An evaluation should distinguish between:

- Initial indexing time.
- Incremental indexing time.
- CPU and memory consumption.
- Persistent storage requirements.
- Query execution time.
- Context returned to the agent.

An initial index may represent a significant cost for a repository that is inspected only once.

For a repository used repeatedly over an extended period, the initial cost can be distributed across many interactions.

A simplified representation is:

```text
Average cost per interaction =
    initial indexing cost / number of interactions
  + average maintenance cost per interaction
  + average query cost
```

This comparison should be performed independently for execution time, computational resources, and financial cost where applicable.

Combining them without a common unit would obscure the actual trade-offs.

Cold-index and warm-index measurements should also be reported separately.

This is particularly relevant when comparing local code intelligence tools with agents that rely exclusively on conventional repository exploration.

## Comparing different language models

The effectiveness of structured retrieval may vary across language models.

A capable model may already navigate a repository efficiently using conventional search and file inspection.

A smaller model might benefit from receiving explicit information about relationships between symbols rather than discovering those relationships independently.

However, a smaller model could also struggle with tool selection, complex schemas, or interpreting graph query results.

These are hypotheses rather than established conclusions.

An evaluation should therefore include multiple model families, reasoning configurations, and cost categories.

The comparison should remain paired within each model: the same model with and without the retrieval integration.

Comparisons between different models can then help investigate whether structured retrieval changes the relative effectiveness of those models.

One particularly interesting question is whether a less expensive model equipped with structured code intelligence can complete tasks that would otherwise require a more capable model.

If supported by reproducible experiments, this could influence how developers select models for different engineering activities.

## Reducing unnecessary tool exposure

Exposing every available capability to an agent is not necessarily the most effective integration strategy.

A large collection of tools can increase the context required for tool definitions and make tool selection more complex.

Some tasks require only a small subset of the available capabilities.

For example, a request to locate a symbol may not require access to advanced graph traversal, architectural analysis, or project management operations.

Possible approaches include:

- Smaller default tool sets.
- Deferred tool discovery.
- Task-specific tool profiles.
- Consolidated interfaces.
- Selective capability exposure.

Each approach introduces its own trade-offs.

A consolidated interface can reduce the number of tool definitions while increasing the complexity of individual tool parameters. Deferred discovery can reduce initial overhead while requiring additional interactions before a capability becomes available.

The appropriate design depends on the agent, model, and workload.

I would evaluate these approaches independently before introducing additional abstraction into the core code intelligence engine.

## Lessons from embedded software engineering

My background in embedded software engineering influences how I approach this problem.

Embedded systems are designed around measurable constraints: memory, processing capacity, communication bandwidth, execution time, and reliability.

Improving one resource often affects another.

Reducing memory consumption may increase execution time. Increasing throughput may require additional buffering. Introducing another abstraction may improve maintainability while increasing computational overhead.

These trade-offs are evaluated against the requirements of the complete system.

AI coding agents introduce a different set of resources, but the underlying engineering principles are similar.

A context window is a constrained resource. Tool execution introduces overhead. Model inference consumes computational resources. Incorrect intermediate decisions can affect subsequent operations.

In both domains, the optimization target should be determined by the system requirements rather than by whichever metric is easiest to measure.

For AI-assisted software engineering, that means prioritizing correct and reliable task completion while reducing unnecessary resource consumption.

## Making benchmarks reproducible

A benchmark becomes substantially more useful when other developers can reproduce it.

For an open-source project, I believe the evaluation should provide:

- Repository URLs and exact commit SHAs.
- Complete task definitions.
- Agent versions and configurations.
- Model identifiers and reasoning settings.
- Tool configurations.
- Indexing conditions.
- Raw execution results.
- Token accounting methodology.
- Correctness evaluation criteria.
- Known limitations and unsuccessful experiments.

This also makes it possible to compare results across different versions of the same software.

A change to the extraction engine, graph representation, or MCP integration can then be evaluated against previously recorded behavior.

The benchmark becomes a regression detection mechanism rather than a static demonstration.

Projects such as [SWE-bench](https://www.swebench.com/) and [HELM](https://crfm.stanford.edu/helm/) provide useful references for evaluating software engineering tasks and language models across multiple dimensions.

However, a benchmark for structured code retrieval also needs workloads that specifically exercise repository navigation, dependency analysis, and context acquisition.

Those workloads should complement broader software engineering benchmarks rather than replace them.

## What this means for TokenSave

The transition towards TokenSave 8.0.0 provides an opportunity to reconsider how the project measures its effectiveness.

Separating the code intelligence engine from the CLI creates a clearer architectural boundary between extracting information about a repository and deciding how an agent should consume that information.

I want the evaluation methodology to reflect that distinction.

The extraction and graph layers can be evaluated through deterministic tests, indexing performance measurements, and query correctness.

The agent integration layer requires a different approach because its behavior depends on language models, tool selection, context management, and the tasks being executed.

Some of the questions I want to investigate are:

- Which engineering tasks benefit most from semantic code retrieval?
- When is conventional text search sufficient?
- How much overhead do different MCP configurations introduce?
- Can a smaller tool set preserve the same task success rate?
- Do less expensive models benefit differently from structured retrieval?
- How does indexing cost affect short and long development sessions?
- Can retrieval strategies adapt to the complexity of individual tasks?

These are open engineering questions, not performance claims.

The answers should influence the future architecture of the project.

If a capability provides little measurable benefit, its complexity should be reconsidered. If a capability produces consistent improvements for a particular workload, the integration should make that capability available under the appropriate conditions.

## Conclusion

The development of AI coding tools introduces optimization problems that cannot be adequately described by token consumption alone.

A retrieval system may reduce context size without improving correctness. An additional tool may introduce overhead while making complex tasks easier to complete. A more expensive model may ultimately produce a lower cost per successful task.

Understanding these trade-offs requires realistic baselines, controlled experiments, reproducible methodologies, and transparent reporting of limitations.

For TokenSave, I want benchmarks to become part of the engineering process, alongside regression tests, architectural decisions, and release validation.

The purpose is not to demonstrate that structured code retrieval is always superior to conventional approaches.

It is to understand where it provides measurable value, where it introduces unnecessary complexity, and how the software can make better use of both approaches.

An optimization is valuable when it improves the behavior of the complete system, not simply when it improves an isolated metric.

## References

- [TokenSave CLI](https://github.com/tokensave-dev/tokensave-cli)
- [TokenSave Core](https://github.com/tokensave-dev/tokensave-core)
- [TokenSave Benchmarks](https://github.com/tokensave-dev/tokensave-benchmarks)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [SWE-bench](https://www.swebench.com/)
- [HELM: Holistic Evaluation of Language Models](https://crfm.stanford.edu/helm/)
- [Engineering TokenSave: Semantic Code Analysis]({% post_url 2026-11-29-engineering-tokensave %})
- [TokenSave: Scoped Graphs and Safer Upgrades]({% post_url 2026-12-05-tokensave-scoped-graphs-and-safer-upgrades %})
