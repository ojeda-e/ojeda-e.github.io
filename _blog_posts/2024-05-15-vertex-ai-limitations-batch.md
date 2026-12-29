---
title: "Vertex AI at Industrial Scale: Batch Predictions"
categories:
    - Blog
tags:
    - ML/AI
    - Recursion
layout: post
permalink: /blog/vertex-ai-limitations-batch/
---

What I learned about file formats, errors and run times while testing batch predictions.

---
This post is part of [a series on Vertex AI](/blog/vertex-ai/). In the first one, on [online predictions](/blog/vertex-ai-limitations-online/), we saw that an endpoint is made for quick answers, and that a large screen needs something else. In drug discovery, a screen can have millions of molecules. Since nobody is waiting for each answer, this is a good case for batch predictions.

## How does a batch job work?

In a batch job there is no endpoint to deploy. We give Vertex AI a model, the files with the input, and a place to save the results. Vertex AI then starts one or more copies of the model, called replicas, divides the input between them, and shuts everything down at the end. We only pay for the machines while the job is running.

I tested it with the same two models of the first post: a small classifier, and a larger model that returns more data for each molecule. These are the things I'd like to have known before I started.

## Preparing the input

Vertex AI accepts several formats, and I tested CSV and JSON Lines. CSV files worked, but only after some preparation, and they were easy to break. Each row has to be written in double quotes, and SMILES can contain the character `\`, which has a special meaning inside quotes. As a result, a valid molecule could become an invalid input.

JSON Lines, a format with one JSON value per line, was more reliable, because any JSON library takes care of those characters for us. It is also a better option for large jobs. Vertex AI can divide a JSON Lines file between replicas automatically, and it can't do that with CSV.

## Collecting the output

The results don't come back in a single file. For 1,000 molecules, I got five files with predictions and one more with the errors. Each line has the input and its prediction:

```json
{"instance": "CCO", "prediction": [0.12]}
```

This is a consequence of dividing the work, and it is easy to handle once you expect it. We need one more step in the pipeline to join the files, and we should use the `instance` to match each prediction with its molecule, instead of relying on the order.

## Expecting some errors

A job can finish and still have errors. I ran the same predictions with the classifier twice, one with a GPU and one without, and both jobs finished with hundreds of errors. On other days, the results were different. From these tests alone, I can't say if the cause was in the platform, in our container or in the data.

What I can say is that a pipeline should be ready for it. After each job, compare the number of predictions with the number of inputs, read the error file, and send only the failed molecules again.

## Do bigger machines help?

To find out, I ran the same predictions 3 times on each machine, with 2,000 to 5,000 molecules and from 4 to 64 virtual CPUs:

{% evidence_lab data="vertex-batch" %}Average of 3 runs for each machine. The thin lines are the error bars. The values are read from the chart in my report and rounded to the minute.{% endevidence_lab %}

All of them took between 16 and 21 minutes. The smallest machine was a bit slower, but from 8 virtual CPUs up I didn't see a clear improvement. Machines with more memory and GPUs didn't make a clear difference either.

Why would a machine that is 16 times larger take about the same time? A likely reason is that much of that time is not spent on the predictions. In the first post, the classifier answered 1,000 molecules in less than a minute with only CPUs. At that speed, 5,000 molecules would take about 5 minutes. The rest is probably the time to prepare the job: according to the documentation, each replica needs about 5 minutes to start, and then it has to load the model and read the files.

The way to go faster is to add replicas, and not to use larger machines. This is also what Google recommends: the smallest machine that can run the model, and more copies of it. Note that a batch job doesn't add replicas on its own, and we have to choose the number before it starts.

## What about the cost?

Since we pay for the machines while they start, a small job is expensive for what it does. In my tests, we were paying for 16 minutes or more to get a few thousand predictions. In a job with millions of molecules, the same preparation time is only a small part of the bill.

There are two more details to consider. The input and the output were stored in Cloud Storage, which has its own cost. Also, a batch job doesn't use the machines of an endpoint that is already running. If you have both, you pay for both.

## When is it a good fit?

If you need an answer in seconds, 16 minutes is a lot. If you have a million molecules and the results can wait until tomorrow, it is nothing. Batch predictions are a good option for large jobs, where the time to start the machines is small compared to the time spent on the predictions. For small jobs, an endpoint with the input divided into several requests can be faster.

If you need more control, for example to add replicas during a job or to combine several models, a framework like [Ray](https://www.ray.io/) gives you more flexibility. The cost is that you have more to build and maintain, which is the usual trade with a managed service.
