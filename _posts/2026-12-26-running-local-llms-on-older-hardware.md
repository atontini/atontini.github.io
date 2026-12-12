---
title: "Running Local LLMs on Older Hardware"
description: "Exploring local language model inference on a ThinkPad T480, with attention to quantization, memory, context size and practical development workloads."
date: 2026-12-26 08:45:00 +0100
categories: [linux, ai, software-engineering]
tags: [LLM, local inference, quantization, ThinkPad, Colibri]
---

Local language model inference is often discussed in the context of modern GPUs and dedicated workstations. I wanted to investigate a different environment: a laptop that I already own and use for development.

My ThinkPad T480 has an Intel Core i5-8350U, four physical cores, eight hardware threads and approximately 32 GB of RAM. It is not a machine I would choose specifically for large language model inference, which makes it an interesting platform for understanding the constraints involved.

<details markdown="1">
<summary>Contents</summary>

- Contents
{:toc}

</details>

## Starting with an existing machine

I experimented with Colibri on Linux and configured the Flint UD-Q3_K_XL model. The setup reported a Vulkan engine and exposed a local server with OpenAI-compatible and Anthropic-compatible API endpoints.

The status command was a useful starting point:

```bash
./c/coli status
```

A running server establishes that the software can start in this configuration. It does not establish that inference is fast enough for interactive coding or that all client features are supported. Those are separate questions that need testing.

## Quantization changes the resource requirements

Model weights are one of the largest contributors to memory consumption during inference. Quantization represents those weights with fewer bits, reducing storage and memory requirements at the cost of potential changes in numerical accuracy.

As a rough illustration, a hypothetical eight-billion-parameter model represented with four bits per parameter requires approximately four billion bytes for the weights alone. Real formats include additional metadata and may use different precisions for different tensors. Runtime allocations add further memory requirements.

The total resident memory is therefore not equivalent to the model file size.

A more aggressively quantized model may fit on older hardware, but whether it remains useful for a particular coding task depends on the model, quantization format and workload.

## Context is another memory budget

Inference engines retain information about previously processed tokens in a key-value cache. Its size depends on the model architecture, context length, cache precision and batching configuration.

Increasing the context window can therefore increase runtime memory requirements even when the weights remain unchanged.

Coding agents make this particularly noticeable because their inputs can include source files, command outputs, tool definitions and previous decisions. The advertised maximum context length is not necessarily the most appropriate operating point for a memory-constrained machine.

For local development, I would begin with a bounded context and measure what changes as the workload grows.

## Measuring the interactive experience

I would separate prompt processing from token generation. A model can generate tokens at an acceptable rate while taking a long time to process a large initial prompt. That distinction matters when an agent reads several files before producing a short answer.

| Metric | What I want to understand |
| --- | --- |
| Model load time | Startup overhead |
| Time to first token | Delay before a response begins |
| Prompt processing rate | Cost of ingesting context |
| Generation rate | Speed of producing a response |
| Peak resident memory | Pressure on system RAM |
| Task correctness | Whether the response is useful |

I would also record the inference backend, thread count, context configuration and whether the model was already loaded. A Vulkan backend should not be assumed to provide better performance than a CPU backend without measurements on the actual hardware.

I have not yet collected a controlled set of measurements for this configuration, so I cannot establish a representative tokens-per-second figure.

## Selecting suitable coding workloads

Not every development activity requires a model to understand an entire repository. Explaining a small function, drafting a test case and summarizing a short diff have different context requirements from investigating a complex regression.

I am interested in whether selective retrieval can help keep local workloads within a practical memory budget. A code intelligence system could provide a bounded set of relevant symbols, while conventional searches remain available for information outside the index.

However, reduced context size is useful only if it preserves the information needed to complete the task. This is the same evaluation problem that arises when measuring hosted coding agents.

A meaningful comparison would use identical tasks and measure both correctness and end-to-end execution time with and without structured retrieval.

## Local inference is a different deployment model

A local server can reduce dependence on external inference endpoints and provide more control over model selection. It also transfers responsibility for model storage, updates, resource management and endpoint security to the machine running it.

An API that resembles a hosted provider's interface does not guarantee identical behavior. Tool calling, streaming and context accounting need to be verified with the intended client. I would keep the server bound to the local machine unless remote access is explicitly required and secured.

## Conclusion

Running a language model on older hardware is useful to me because it exposes resource constraints that are otherwise easy to overlook. The question is not whether a laptop can reproduce the experience of a hosted frontier model. It is which workloads it can complete correctly within an acceptable time and memory budget.

That distinction makes local inference an engineering experiment rather than a competition between hardware specifications.

## References

- [llama.cpp](https://github.com/ggml-org/llama.cpp)
- [Vulkan](https://www.vulkan.org/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
