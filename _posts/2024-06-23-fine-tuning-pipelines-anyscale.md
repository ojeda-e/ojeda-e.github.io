---
title: "Designing a Fine-Tuning Pipeline with Anyscale"
categories:
    - Blog
tags:
    - ML/AI
    - Recursion
layout: post
permalink: /blog/fine-tuning-pipelines-anyscale/
---

How I designed and built a pipeline to go from new data to a model ready to deploy.

---

In drug discovery, a molecule that works in a test tube is only the beginning. We also need to know how the body absorbs it, how long it stays there and if it is toxic. These are called ADMET properties, and measuring them in a lab takes time. At Recursion, my team trained models to predict them, and in 2024 I designed a pipeline to automate that training. Then I built it. In this post, I go through the design and the decisions behind it.

## Where did we start?

By early 2024, we already had a pipeline to deploy our models. It started when a data scientist registered a model in Weights & Biases (W&B). From there, it built a container and created an endpoint in Vertex AI, which I wrote about in [another series](/blog/vertex-ai/).

That pipeline covered only one end of the cycle. Everything before the registry, such as preparing the data, finding the training settings and evaluating the model, was done by hand. This works well for a few models. However, each new property needs its own model, and each new batch of experiments is a reason to train it again.

## What does it take to fine-tune a model?

Our models were built on [MolE](https://www.nature.com/articles/s41467-024-53751-y), a foundation model that reads a molecule as a graph of atoms. MolE is pretrained in two steps. In the first one, it learns chemistry by predicting the environment of each atom. In the second one, it learns biology from [about 456,000 molecules and 1,310 tasks](https://arxiv.org/abs/2211.02657) of the ChEMBL database.

We don't repeat those steps for each property. We take the pretrained model and train it a bit more with a small dataset, for example a table with a column of molecules and a column with the measured property. This is fine-tuning.

Before that, there is a step we called calibration. Two settings have a big effect on the result: the learning rate, which controls how much the model changes at each step, and the dropout, which turns off some of its connections at random to avoid memorizing the data. The best values depend on the dataset, and the way to find them is to try.

How many trials is that? The MolE [preprint](https://arxiv.org/abs/2211.02657) is a good example. It compares six learning rates and three values of dropout, which gives 18 combinations. Each one is tested with 5-fold cross-validation, and we end up with 90 trainings to choose the settings of a single model.

## The design

The good news is that those 90 trainings don't depend on each other, and they can run at the same time. This is what [Ray Tune](https://docs.ray.io/en/latest/tune/index.html) is made for, and Anyscale runs Ray in the cloud without having to manage the machines. We had planned to build this pipeline a few months before. When the company decided to adopt Anyscale as its ML platform, we postponed it to align with the tools the rest of the company would use.

This is the full cycle, with the new part at the top:

<figure><img src="/assets/images/fine-tuning-pipelines/pipeline.svg" alt="Flow diagram. In the training pipeline, new data goes to calibration, which searches for the best learning rate and dropout. The best values go to fine-tuning, which starts from the pretrained model, and then to validation with benchmarks, metrics and plots. If the model is not good enough, it goes back. If it passes, it goes to the model registry in Weights and Biases, which starts the deployment pipeline that already existed: deployment and predictions." width="420" height="783"><figcaption>The full cycle of a model. The training pipeline ends in the model registry, where the deployment pipeline starts.</figcaption></figure>

Let's follow a new dataset through it:

1. _Calibration._ Ray Tune trains one model for each combination of learning rate and dropout, and keeps the best values.
2. _Fine-tuning._ The pretrained model is trained with the new data and those values.
3. _Validation._ The model is compared against benchmarks, with metrics and plots to review. If it isn't good enough, it goes back instead of moving forward.
4. _Registry._ A model that passes is registered in W&B, together with the version of the data that produced it.

The last step is the one that connects both pipelines. The registry was already the trigger for the deployment, and the new pipeline only had to finish where the other one starts. Prefect coordinates the steps, and we didn't have to change anything in the part that was already working.

To give you an idea of the calibration, this is a small example with Ray Tune. It is not the code we used at Recursion, and `fine_tune` stands for any function that trains a model and returns its error:

```python
from ray import tune


def calibrate(config):
    error = fine_tune(
        learning_rate=config["learning_rate"],
        dropout=config["dropout"],
    )
    tune.report({"error": error})


tuner = tune.Tuner(
    tune.with_resources(calibrate, {"gpu": 1}),
    param_space={
        "learning_rate": tune.grid_search([1e-5, 8e-6, 5e-6, 3e-6, 1e-6, 5e-7]),
        "dropout": tune.grid_search([0, 0.1, 0.15]),
    },
    tune_config=tune.TuneConfig(metric="error", mode="min"),
)
best_values = tuner.fit().get_best_result().config
```

Ray Tune runs the 18 combinations, as many at a time as the GPUs allow. With more GPUs, the search takes less time and the code stays the same.

## Which decisions mattered the most?

_Don't depend on one model._ All our models used MolE at the time, but foundation models change fast. In the design, the base model is one more input of the pipeline. If a better one comes out, we can replace it without starting over.

_Keep the scope small._ We also wanted to move the predictions from Vertex AI to Anyscale. I left that out of this proposal, because changing the training and the serving at the same time makes any problem harder to find.

_Agree on the words._ The proposal opens with a glossary. Pretraining, calibration and fine-tuning are easy to mix up, and the readers included data scientists, engineers and medicinal chemists.

## What happened next?

After the proposal, I built the pipeline. The part I had left out came next: we moved the predictions to Anyscale too, with one service for a single request or for millions of molecules. I wrote about it in [Building a Scalable Prediction Service with Anyscale](/blog/anyscale-services/).

## Take home message

When we think about automating the training of a model, the training itself gets most of the attention. In this design, a large part of the work was around it: how the data comes in, how we decide if a model is good enough, and how it reaches the people who need it. Tools like Ray and Anyscale make the search faster. Connecting it to the rest of the cycle is what makes it useful.
