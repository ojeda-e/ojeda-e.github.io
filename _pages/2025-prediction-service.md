---
title: A Prediction Service with Ray and Anyscale
permalink: /portfolio/ml-engineering/
layout: portfolio-post
hide: true
blog-post: /blog/anyscale-services/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_distributedcomputing-raysummit-ai-activity-7247695329951657984--ZaV
year: 2025
card_title: "Ray / Anyscale"
cover: assets/images/covers/ml-engineering.jpg
description: "A service to predict properties of chemical compounds, from a few to millions, with Ray and Anyscale."
---

At Recursion, we first served our models with [Vertex AI](/portfolio/ml-engineering/vertex-ai/). It worked well for many cases, but we found some limits at our scale. When the company adopted [Anyscale](https://www.anyscale.com/), a platform built on [Ray](https://www.ray.io/), we decided to migrate. Ray is an open-source library to distribute Python code across many machines.

Our users had very different needs. Some of them wanted an answer right away for a few molecules, for example to know if one is toxic. Others had libraries of 10 to 20 million molecules every two weeks. Both groups were already running predictions on Vertex AI. The question was: how do we build one service that works for a few molecules and for millions of them, and change the platform underneath without breaking their work?

### Tools and methods

- Ray and Anyscale
- [Triton Inference Server](https://github.com/triton-inference-server/server)
- Python
- Weights & Biases

### What did I do?

- Designed a base class with everything the predictions have in common, such as validating the input, checking the health of the service and returning the results in the same format.
- Built two predictors on top of it: one for real-time requests, and one that splits large files into batches, which Anyscale processes in parallel.
- Validated each SMILES, the line of text that describes a molecule, before it reaches the model, to catch bad inputs early and avoid wasting compute.
- Connected the service to the model catalogue of [Porygon](/portfolio/ml-engineering/porygon/), where each model is an entry with its own configuration.
- Kept Vertex AI and Anyscale side by side during the migration, with Vertex AI as the default until the models were ready.

### Results

<figure><img src="/assets/images/anyscale-services/service.svg" alt="Flow diagram. A user sends molecules and the name of the model to run. The service finds the model in the catalogue and validates each molecule. A few molecules go in one request, in real time. Up to 20 million go in batches, in parallel. In both cases Anyscale runs the model, and the predictions come back in the same format." width="320" height="438"><figcaption>One service for two kinds of users. Only the way of sending the molecules changes.</figcaption></figure>

- Deploying a model took about 90% less effort, and we could release 4 times more often.
- Users moved from Vertex AI to Anyscale by changing one parameter.
- The same service works for a few molecules or for 20 million, with the same checks and error messages.
- Adding a new model takes less than 10 lines of code.
