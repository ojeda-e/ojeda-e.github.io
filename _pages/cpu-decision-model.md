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
github: https://github.com/ojeda-e/vllm/tree/cpu-optimization
description: "Optimizing DiffusionGemma with vLLM to serve a decision model on CPU at League: faster and cheaper decisions, and a check of how many of them change."
---

A decision model reads an input, such as a conversation, and answers structured questions with a probability for each option instead of writing free text. At [League](https://league.com/), we wanted to serve one in our own environment, with low latency and without paying for a large GPU around the clock. I got [DiffusionGemma](https://huggingface.co/google/diffusiongemma-26B-A4B-it), an open model from Google, to make decisions on CPU with [vLLM](https://github.com/vllm-project/vllm). Then I made it faster, and checked whether it still makes the same decisions.

<figure><img src="/assets/images/decision-model-on-cpu/one-step.svg" alt="Two diagrams of how vLLM runs a decision. Before, it takes two forward passes: one to read the prompt and one to fill in the answers. After, a single forward pass does both." width="740" height="540"></figure>

The full story is in a two-part series on Hugging Face: [Part I](https://huggingface.co/blog/LeagueLabs/optimizing-diffgemma-decision-model-vllm-cpu-i) covers speed and cost, and [Part II](https://huggingface.co/blog/LeagueLabs/optimizing-diffgemma-decision-model-vllm-cpu-ii) covers the decisions.

### Tools and methods
- vLLM
- DiffusionGemma 26B-A4B
- [Intel AMX](https://www.intel.com/content/www/us/en/products/docs/accelerator-engines/what-is-intel-amx.html)
- Google Cloud C3 and C4 machines
- Vertex AI
- [JevBench](https://github.com/fstandhartinger/jevbench)

### What did I do?
- Fixed three problems that affected DiffusionGemma on CPU. The fixes are merged in vLLM ([#59107](https://github.com/vllm-project/vllm/pull/59107), [#59992](https://github.com/vllm-project/vllm/pull/59992), [#59829](https://github.com/vllm-project/vllm/pull/59829)).
- Removed one of the two forward passes behind each decision. The template for the answers arrives with the request, and the model can fill it in while it reads the prompt. This change is under review in vLLM ([#61480](https://github.com/vllm-project/vllm/pull/61480)).
- Compared latency, throughput and cost on two Google Cloud machines with Intel CPUs, C3 and C4.
- Compared the decisions of the original and the faster build one by one, on the 231 public questions of JevBench. I also separated the effect of the optimization from batching, hardware and numerical precision.

### Results
- **Cost saved: ~$3,750 per month** for each machine that is always running: $996 on C4 instead of $4,754 on an A100 GPU (October 2026 prices).
- **18.8% lower latency on C4**: with one request at a time, a typical decision takes about 540 ms instead of 660 ms.
- **No significant change in accuracy**: on C4, the optimization changed only 2 of 231 JevBench decisions, both in the hard tier.
