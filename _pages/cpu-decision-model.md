---
title: A Low-Cost Decision Model on CPU
year: 2026
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/cpu-decision-model/
portfolio_order: 2
card_title: "Decision Models on CPU"
blog-post: /blog/decision-model-on-cpu/
cover: assets/images/covers/cpu-decision-model.jpg
huggingface-post: https://huggingface.co/blog/LeagueLabs/optimizing-diffgemma-decision-model-vllm-cpu-i
github: https://github.com/ojeda-e/vllm/tree/cpu-optimization
description: "Serving DiffusionGemma as a decision model on CPU with vLLM at League: about half a second per decision, at a fifth of the monthly price of an A100 GPU."
---

After [TypeSafe AI](https://typesafe.ai/) introduced [Jev](https://docs.typesafe.ai/models), I started to look for ways to use decision models in our agents at [League](https://league.com/). While a patient waits for a reply, an agent has to make small decisions about the direction the conversation takes. For example, is this conversation about billing, symptoms or scheduling an appointment? A decision model answers this kind of question with a probability for each option, instead of writing text in prose. Since the options are known in advance, the answers are quick to produce and easy to check.

I identified [DiffusionGemma](https://huggingface.co/google/diffusiongemma-26B-A4B-it), an open model from Google, as a good candidate for some of these tasks. However, its original precision BF16 requires an A100 GPU, which is expensive and hard to get in the cloud. I did a deep dive to find the most expensive part of running the model. As in other transformers, most of the work is matrix multiplication, which is what GPUs are so good at. On top of that, vLLM was running the model twice for each decision, once to read the prompt and once to fill in the answers. Then I asked myself: what would I need to make this run fast enough on a CPU?

### Tools and methods
- [vLLM](https://github.com/vllm-project/vllm)
- [DiffusionGemma 26B-A4B](https://huggingface.co/google/diffusiongemma-26B-A4B-it)
- Google Cloud C3 and C4 machines, with [Intel AMX](https://www.intel.com/content/www/us/en/products/docs/accelerator-engines/what-is-intel-amx.html)
- [JevBench](https://github.com/fstandhartinger/jevbench), a public benchmark for decision models

### What did I do?
- Optimized DiffusionGemma to run on CPU with vLLM.
- Contributed to vLLM with three changes to support CPU optimization:
   - [support for narrower templates PR #59107](https://github.com/vllm-project/vllm/pull/59107),
   - [a fix for a crash at startup PR #59992](https://github.com/vllm-project/vllm/pull/59992),
   - [a fix for corrupted answers PR #59829](https://github.com/vllm-project/vllm/pull/59829).
- Removed one of the two forward passes behind each decision, with a new flag called `single_pass_reads`. The template for the answers arrives with the request, and the model can fill it in while it reads the prompt. This change is [under review in vLLM](https://github.com/vllm-project/vllm/pull/61480).
- Compared the latency and cost of the original and the faster build on C3 and C4.
- Checked whether both builds make the same decisions, one by one, on the 231 public questions of JevBench.

### Results

<figure style="margin-block: 2.5rem"><img src="/assets/images/decision-model-on-cpu/latency.svg" alt="Bar chart of the latency of a slow request with the vLLM build and the optimized build, against a target of 1 second. On C4 it goes from 1,059 to 813 milliseconds, and on C3 from 1,130 to 889 milliseconds. Only the optimized build stays under the target." width="441" height="290"></figure>

- Cost saved: ~$3,750 per month for each machine that is always running, $996 on C4 instead of $4,754 on an A100 GPU*. <sidenote role="note">*October 2026 prices.</sidenote>
- 18.8% lower latency on C4: with one request at a time, a typical decision takes about 540 ms instead of 660 ms.
- No significant change in accuracy: on C4, 194 of 231 answers are right instead of 196, and only 2 decisions changed.

The faster build is a good fit for requests that mostly arrive one at a time. With four at a time, it doesn't pass my check for stable decisions yet, and under constant load each decision costs less on a GPU. The decisions have their own article, in [Part II](https://huggingface.co/blog/LeagueLabs/optimizing-diffgemma-decision-model-vllm-cpu-ii) of the series on Hugging Face.
