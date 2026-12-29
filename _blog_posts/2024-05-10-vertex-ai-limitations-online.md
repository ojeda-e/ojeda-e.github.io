---
title: "Vertex AI at Industrial Scale: Online Predictions"
categories:
    - Blog
tags:
    - ML/AI
    - Recursion
layout: post
permalink: /blog/vertex-ai-limitations-online/
---

What I learned about timeouts, response sizes and GPUs while serving two very different models.

---

This post is part of [a series on Vertex AI](/blog/vertex-ai/), the managed platform of Google Cloud to train and deploy ML models. At Recursion, I evaluated it to serve models that predict the chemical properties of a molecule. Here I focus on online predictions, where a model is deployed to an endpoint and answers each request right away.

Before going into the details, let me introduce the models. As input, they take a list of SMILES, which is a way to write a molecule as a line of text. I tested two of them. The first one is a small classifier built on [MolE](https://www.nature.com/articles/s41467-024-53751-y), a transformer-based model for molecular graphs. It predicts a value for every gene, but in these benchmarks it returns only the gene we need, which is very little data for each molecule. The second one is a larger model that returns much more. This difference turned out to be the key to understand the results.

## The first limit: 60 seconds per request

To find the limits of the endpoint, I sent requests of different sizes. With 1,000 molecules in a single request to a model based on MolE, I got this error:

```bash
503 Took too long to respond when processing
endpoint_id: <endpointID>, deployed_model_id: <modelID>
```

The reason is that Vertex AI closes an online request after 60 seconds. In those first tests, about 600 molecules was a safe number, and I wrote in my notes that the timeout was too short for our scale. However, 60 seconds is already a long time for an online request. An endpoint is designed to answer while someone, or another service, is waiting. If a request takes a full minute, it is worth looking at the model first.

That's what I did with the classifier. At first, it returned the predictions for all genes, and large requests didn't fit in the 60 seconds. Since we only needed one gene at a time, I built a FastAPI app that filters the results before sending them. The model still calculates every gene, but there is much less data to prepare and send.

With the filter in place, I measured the time of each request with and without a GPU, and these are the results for both models:

{% evidence_lab data="vertex-online" %}Average time of each request, measured from my laptop, with the fastest GPU for each model. The values are read from the charts in my report and rounded to the second.{% endevidence_lab %}

On a machine with only CPUs, the classifier needed almost a minute for 1,000 molecules, right at the edge of the limit, and more than 1,200 didn't fit in 60 seconds. With a GPU, it was about five times faster, and even 1,200 molecules took less than 10 seconds. The timeout was no longer a problem, and we didn't have to change anything in the platform.

## The second limit: the size of the response

The larger model was a different story. Here, 60 molecules took less than 30 seconds, but larger requests failed with a different error:

```bash
400 Response size too large. 
Received at least 31500352 bytes; max is 31457280.
```

This time, the limit was the amount of data. The maximum was about 30 MB per response, and 60 molecules were enough to fill it, which means around half a megabyte for each molecule. The classifier never reached this limit because its answers are much smaller.

A faster machine can't fix this one. Depending on the GPU, the larger model was only between 2% and 14% faster, and the response has the same size no matter how fast it is calculated. Part of the time is probably spent on preparing and sending all that data, and a GPU doesn't help with that. A longer timeout wouldn't help either.

## Do bigger machines help?

I also compared machines with 4, 8, 16 and 32 virtual CPUs. The best one was only about 5% faster than the smallest one, which is not a significant difference. More CPUs don't help if the model can't use them, and that depends on the model and its code, not on Vertex AI.

GPUs were worth testing for each model, because the gain went from almost nothing to five times faster. If you plan to use them, check the quota of your project first. Each type of GPU has a limit per region, and I found ours when a deployment failed in the middle of the benchmarks.

## What can we do about it?

The right option depends on the limit you find:

- _If the request takes too long, make the model faster first._ Try a GPU, and look for improvements in the code. In 2024, it was also possible to ask Google Cloud support for a longer timeout.
- _If the response is too large, return less data._ Check first if you need everything the model returns. That's what the filter by gene did for the classifier. If you do need everything, split the input: smaller requests stay below the limit, and several can run at the same time.
- _If you have millions of molecules, use a batch job._ Nobody is waiting for an immediate answer, and an endpoint is not the right tool. I describe this option in the [next post](/blog/vertex-ai-limitations-batch/).

## Take home message

Both limits make sense for a service designed for quick answers, and neither of them was a problem for small requests. What I'd recommend is to test each model with requests of different sizes before choosing how to serve it. In our case, two models on the same platform needed two different solutions.

These benchmarks are from early 2024, with our models and 3 to 10 repetitions for each measurement. Your numbers will be different, but the two limits are easy to check.
