---
title: Serving Drug Discovery Models with Vertex AI
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/ml-engineering/vertex-ai/
hide: true
project-description: https://cloud.google.com/vertex-ai
blog-post: /blog/vertex-ai/
year: 2024
card_title: "Serving Models with Vertex AI"
cover: assets/images/covers/vertex-ai.jpg
description: "Testing the limits of Vertex AI to serve drug discovery models, and saving about $40K per month."
---

At Recursion, we had models that predict the chemical properties of a molecule, and we needed a place to serve them. They were [transformer-based models](https://www.nature.com/articles/s41467-024-53751-y) fine-tuned with our own data, and the scale was the challenge: in drug discovery, a screen can have millions of molecules.

[Vertex AI](https://cloud.google.com/vertex-ai) is the managed platform of Google Cloud to train and deploy models. It promises to take care of the infrastructure, which leaves you more time for the models and the data. It looked like a good fit, but tutorials and small datasets don't tell you how a platform behaves in production. In early 2024, as we started to deploy our models there, I wanted to answer one question: could Vertex AI handle our scale?

### Tools and methods

- Vertex AI, with the `aiplatform` Python SDK
- FastAPI and Docker
- Codefresh pipelines
- GitHub Actions

### What did I do?

- Automated the deployment of our models to Vertex AI endpoints, with a library called [Porygon](/portfolio/ml-engineering/porygon/).
- Benchmarked online predictions, where a model answers each request right away, with two models, different machines and GPUs.
- Benchmarked batch predictions, the option for large screens, on machines from 4 to 64 virtual CPUs.
- Built a FastAPI app that returns only the gene we needed. Our MolE classifier predicts a value for every gene, and large requests didn't fit in the 60-second timeout.
- Documented the limits of each option and how to work with them.
- Wrote a report for the company with my recommendation.

### Results

<figure><img src="/assets/images/vertex-ai/online-predictions.svg" alt="Bar chart of the time to answer one request with our small classifier. With only CPUs it goes from 15 seconds for 200 molecules to 55 seconds for 1,000 and 1,200, close to the 60-second timeout. With a GPU it stays between 7 and 9 seconds." width="420" height="418"><figcaption>Average time of each request with our small model, rounded to the second.</figcaption></figure>

- A GPU made our small model about 5 times faster, and it answered 1,200 molecules in less than 10 seconds, well below the 60-second timeout.
- Our larger model reached a different limit, about 30 MB per response, with only 60 molecules. A GPU couldn't change that.
- Batch jobs with a few thousand molecules took 16 to 21 minutes, even on machines 16 times larger, which makes them a better fit for much larger screens.
- Cost saved: ~$40K per month in infrastructure, by choosing the best GPU and returning only the gene we needed.
- We served our models with Vertex AI until we migrated to [Anyscale](/portfolio/ml-engineering/).
