---
title: Fine-Tuning Pipelines with Anyscale
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/ml-engineering/fine-tuning-pipelines/
hide: true
blog-post: /blog/fine-tuning-pipelines-anyscale/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_ai-machinelearning-drugdiscovery-activity-7217196395261304832-2aU8
youtube: https://www.youtube.com/watch?v=Te02lHSsxr4
year: 2024
card_title: "Fine-Tuning Pipelines"
cover: assets/images/covers/fine-tuning-pipelines.jpg
description: "Using Anyscale to automate the fine-tuning of drug discovery models, from new data to predictions."
---

By early 2024, the deployment of our models at Recursion was already automated with [Porygon](/portfolio/ml-engineering/porygon/), a library I had started a few months before. When a data scientist registered a new model, Porygon built its custom container, added it to the Vertex AI Model Registry, and created [an endpoint in Vertex AI](/portfolio/ml-engineering/vertex-ai/) to serve the predictions. However, that was only the last part of the full ML cycle. We still needed to automate the data preparation, find the best training settings, and fine-tune the model.

Our models were built on [MolE](https://www.nature.com/articles/s41467-024-53751-y), a foundation model for molecules. To predict a new property, for example how a drug is absorbed, we took the pretrained model and fine-tuned it with a smaller dataset.

The best training settings change with the data, which means that the search starts again with every new dataset. When the company decided to adopt [Anyscale](https://www.anyscale.com/) as its ML platform, we worked on a pipeline that covered the full ML cycle for our ADMET models, from new data to endpoint deployment.

### Tools and methods

- Anyscale and Ray Tune
- Prefect
- Weights & Biases
- Docker and CI pipelines

### What did I do?

- Mapped the full cycle of a model, to find which steps were automated and which ones were still manual.
- Wrote a proposal for the teams involved, from data scientists to medicinal chemists.
- Designed and built a training pipeline that searches for the best learning rate and dropout, fine-tunes the model and validates it.
- Built the orchestration with Prefect, which runs the steps in order.
- Connected it to [the deployment pipeline](/portfolio/ml-engineering/porygon/) we already had, with the model registry as the meeting point.
- Kept the training independent of MolE, to use the same pipeline with other base models.

### Results

<figure><img src="/assets/images/fine-tuning-pipelines/pipeline.svg" alt="Flow diagram. In the training pipeline, new data goes to calibration, which searches for the best learning rate and dropout. The best values go to fine-tuning, which starts from the pretrained model, and then to validation with benchmarks, metrics and plots. If the model is not good enough, it goes back. If it passes, it goes to the model registry in Weights and Biases, which starts the deployment pipeline that already existed: deployment and predictions." width="320" height="583"><figcaption>The full cycle of a model. The training pipeline ends in the model registry, where the deployment pipeline starts.</figcaption></figure>

- One automated cycle: a new dataset can become a deployed model with almost no manual steps.
- The search for the best settings runs in parallel in the cloud, because the trainings don't depend on each other.
- The training moved to Anyscale first, and the predictions followed with [a new service](/portfolio/ml-engineering/).
