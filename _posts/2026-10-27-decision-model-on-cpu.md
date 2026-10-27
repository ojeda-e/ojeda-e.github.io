---
title: "CPU optimization for decision models with vLLM"
tags:
    - ML/AI
    - League
permalink: /blog/decision-model-on-cpu/
description: "A short version of our two-part series on running DiffusionGemma as a decision model on CPU with vLLM: how I made it faster, and how I checked its decisions."
---

Can a decision model on a CPU be cost-effective and still accurate? We got latency down to about half a second, at a cost ~80% lower than an A100 GPU.

---

I work as an ML Research Engineer at [League](https://league.com/), where one of my tasks is to optimize conversational AI agents for healthcare. While a patient waits for a reply, an agent has to make small decisions about the direction the conversation takes. For example, is the conversation about billing, symptoms or scheduling an appointment?

## Decision models for healthcare

After the announcement of [Jev](https://docs.typesafe.ai/models), a decision model from [TypeSafe AI](https://typesafe.ai/), I thought this type of model could be a good fit for some parts of our agents. A decision model answers this kind of question with a probability for each option, instead of replying with plain text. Since the options are known in advance, the answers are quick to produce and easy to check, and both matter in conversational AI.

However, working with healthcare means that we work with sensitive and highly regulated data. Therefore, using Jev, which is a hosted service, doesn't really meet our needs. Instead, we could self-host a model with open weights in our own environment. I chose [DiffusionGemma 26B](https://huggingface.co/google/diffusiongemma-26B-A4B-it), Google's diffusion model for text generation, and I serve it with [vLLM](https://github.com/vllm-project/vllm), an open-source inference engine.

## Overcoming GPU scarcity

For some of our agents, traffic comes in bursts, with long quiet periods in between. In its original precision, BF16, DiffusionGemma needed an [A100 GPU](https://docs.cloud.google.com/compute/docs/gpus#a2-ultra-vms), and one that is always running costs $4.7k USD a month, whether requests arrive or not. GPUs are also scarce on the cloud, and their availability decides what we can deploy, and when. I wanted a solution that works for bursty traffic without being expensive or hard to get. What if we use CPUs instead?

### The bottleneck of CPUs for AI

The expensive part of running a transformer is matrix multiplication, and that is the work GPUs are so good at. A CPU can do it too, but it usually takes much longer.

However, some Intel processors now have dedicated hardware for it, called [AMX](https://www.intel.com/content/www/us/en/products/docs/accelerator-engines/what-is-intel-amx.html), which stands for Advanced Matrix Extensions. This brings the CPU closer to a GPU for the operation that matters most in ML inference.

On Google Cloud, there are a couple of machines with AMX that can hold the model: [C3](https://docs.cloud.google.com/compute/docs/general-purpose-machines#c3_series), for about $1.8k USD a month, and [C4](https://docs.cloud.google.com/compute/docs/general-purpose-machines#c4_series), for $996 USD a month. C4 is the more appealing of the two, at about a fifth of the cost of an A100 GPU.<sidenote role="note" style="--note-top: 50%">C3 has 44 vCPUs and C4 has 24.</sidenote>

Cost is not the only consideration, though. We work with patients and healthcare providers, and they can't wait long for a reply. Our target was to answer in under 1 second for 95% of the requests, and the question was whether a CPU could do it.

## Optimizing on CPU

A machine with AMX is only one part of the solution. The other part is the inference engine, the software that loads the model, receives the requests and decides how to run them. vLLM is one of the most popular, and it already runs on CPU and makes use of AMX.
 
However, that doesn't mean that our model runs well on a CPU out of the box. vLLM's support for decisions with DiffusionGemma was initially tested only on GPU, and my first attempts on CPU failed. Once they worked, there was still room to make them faster. vLLM was running each decision with an extra step, which barely matters when a model writes a long text. For a short decision, it takes a good part of the time.

### Removing a forward pass

In vLLM's implementation of DiffusionGemma, inference was taking two steps for each decision. The first one reads the prompt, and the second one fills in the answers. Each step is a forward pass, a full run through the model, which is expensive on a CPU. Removing one of them would make each decision faster, and also save costs.

When a model writes free text, having separate steps makes sense, because each step depends on the previous one. A decision is different. The model fills in a template with one open slot per question, and that template arrives with the request. Since it doesn't depend on the first step, both steps can run together. I added this to vLLM as a flag called `single_pass_reads`:

<figure><img src="/assets/images/decision-model-on-cpu/one-step.svg" alt="Two diagrams. Before, in vLLM v0.32.0, step 1 reads the prompt and writes it to the KV cache, while the template waits for step 1 to end. Step 2 reads the KV cache, fills in one slot per question and returns the probability of each option. Each step is a forward pass. After, with single_pass_reads, one step reads the prompt and fills in the answers in a single forward pass, and returns the same kind of output." width="740" height="540"><figcaption>How vLLM runs a decision, before and after <code>single_pass_reads</code>. The work is the same, but it takes one forward pass instead of two. Adapted from Figure 3 of Part&nbsp;I.</figcaption></figure>

The change makes each decision faster and more cost-effective. On C4, a single request now takes 18.8% less time, and each decision costs 5 to 13% less when several requests arrive at once. In the table below, p95 is the time that 95% of the requests stay under, and the cost is for ten requests at a time:

<figure style="display: grid; justify-content: center">

| On C4 | Before | After |
|---|---|---|
| Median latency | ~660&nbsp;ms | ~540&nbsp;ms |
| Slowest prompt format, p95 | 1,059&nbsp;ms | 813&nbsp;ms |
| Cost of 1,000 decisions | $0.095 | $0.088 |

</figure>

However, a CPU is not always the best option. If your traffic keeps a machine busy all the time, instead of coming in bursts, each decision costs less on a GPU, and that is likely the better choice.

### Contributing to vLLM

Before I could make these decisions faster, I had to make them work on CPU. I proposed every change upstream, in the open-source project, to make it useful for others too. Three fixes are already merged and included in vLLM v0.32.0:

- [Support for narrower templates on CPU](https://github.com/vllm-project/vllm/pull/59107), which are faster to run.
- [A fix for a crash at startup](https://github.com/vllm-project/vllm/pull/59992), caused by a mismatch in a data type.
- [A fix for corrupted answers](https://github.com/vllm-project/vllm/pull/59829), which appeared when testing asynchronous scheduling on CPU.

The optimization itself, [`single_pass_reads`](https://github.com/vllm-project/vllm/pull/61480), is under review, together with [two](https://github.com/vllm-project/vllm/pull/61693) [smaller changes](https://github.com/vllm-project/vllm/pull/61679) to how vLLM computes probabilities for the prompt.

## Results

To see what the optimization changes in practice, I compared two builds of vLLM: the original one and the optimized one, with `single_pass_reads` on. I ran both on C4 and C3.

### Latency

With one request at a time, the original build missed our 1-second target for the slowest prompt format on both machines. With the optimized build, every format meets it. The widget also shows what each machine costs, next to an A100:

{% evidence data="vllm-speed" %}Latency of a slow request (p95 of the slowest prompt format) or a typical one (median), sent one at a time, with the A100 as a reference from an earlier setup.{% endevidence %}

The A100 is still about three times faster, but C4 is fast enough for our target. 

<div class="beside-note">

However, when several requests arrive together, each one waits longer. On C4, p95 goes above 1 second with three requests at a time. The optimization still helps, but the gain gets smaller.

<sidenote role="note">
The median latency is 13 to 14% lower with 2 concurrent requests, and 4.5 to 7.3% lower with 20.
</sidenote>
</div>

### Accuracy

So far, we have a faster and more cost-effective model. Is it still accurate? To check, I ran both builds on [JevBench](https://github.com/fstandhartinger/jevbench), a public benchmark with 231 questions for decision models. The total of right answers moved by only 2 on each machine, in opposite directions, and neither difference is statistically significant. With so few changes, though, a statistical test can't tell us much:

{% answers data="vllm-accuracy" %}Each dot is a question, answered by both builds.{% endanswers %}

### Decision shifts

Accuracy tells us how many answers are right, but not whether they are the same answers as before. In healthcare, a different decision can mean a different follow-up for a patient. For that reason, a faster model is only useful if it keeps making the same decisions.

The optimization doesn't change what the model computes, only how the work is grouped. However, a different grouping can change the order in which numbers are added. The order matters because the model runs in BF16, where every addition is rounded. In a different order, the result can be slightly different. When two options are close, that can be enough to change the decision.

To check, I compared the answers to the same 231 questions, one by one. On C4, the optimization changed 2 decisions. The surprise came when I moved the original build from C3 to C4. Changing the machine alone changed 10 decisions.

In other words, choosing another machine changed more decisions than my optimization did. The widget below compares both with other changes, one at a time:

{% evidence data="vllm-decisions" %}Each bar starts from the original build and changes one thing.{% endevidence %}

Is it rounding or a bug? To tell them apart, I repeated the 23 most sensitive questions in FP32. If the optimization computed something different, the decisions would still change. None of them did, which points to rounding.

I called the decisions stable if the optimization changed at most one more than the original build does with four requests at a time. With requests sent one at a time, it passes on both machines: 2 against 2 on C4, and 4 against 3 on C3. With four requests at a time, it doesn't pass yet. This matters for traffic that comes in bursts, where several requests can arrive together. For now, I would use the faster build for requests that mostly arrive one at a time.

## Read the full story

Are the decisions still the same? Almost. With one request at a time, the optimization changed 2 of 231 decisions on C4, fewer than changing the machine did.

All the benchmarks and the caveats are in our two-part series on Hugging Face: [Part I](https://huggingface.co/blog/LeagueLabs/optimizing-diffgemma-decision-model-vllm-cpu-i) covers speed and cost, and [Part II](https://huggingface.co/blog/LeagueLabs/optimizing-diffgemma-decision-model-vllm-cpu-ii) covers the decisions. If you want to try `single_pass_reads`, run these checks on your own workload before you turn it on!
