---
title: Data Version Control (DVC) in Drug Discovery Pipelines
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/ml-engineering/data-version-control.html
hide: true
blog-post: /blog/dvc-drug-discovery-pipelines/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_pydata-python-machinelearning-activity-6998370978602909696-lTlM
youtube: https://www.youtube.com/watch?v=FbIyKjOdiI8
github: https://github.com/ojeda-e/dvc-dd-pipelines
year: 2022
card_title: "Data Version Control in Drug Discovery Pipelines"
cover: assets/images/covers/data-version-control.jpg
description: "Using DVC for data version control and experiment tracking in early stages of ML-driven drug discovery."
---

When I first started applying machine learning to drug discovery at Cyclica, I quickly realized that biological data is heterogeneous, high-dimensional, conditional, and research-biased.

Experiments are a fundamental part of the training process, but running the same experiment twice may give two different results. The seed, the local workspace, or the way the data was sanitized can all change the outcome. To make a pipeline reproducible, we need to keep track of all of them.

In software, Git solves this problem for code, but it wasn't made for large datasets. How could we track our data, experiments, and models in the same way we track our code? That's what [Data Version Control](https://dvc.org/) (DVC) does, and we used it at Cyclica for our drug discovery pipelines.

### Tools and methods

- DVC
- Docker
- RISE (for slides)
- GitHub Actions

### What did I do?

- Automated the curation of public datasets, such as ChEMBL and PubChem, into a single versioned repository.
- Used DVC to version the datasets, the preprocessing steps and the models together.
- Split the pipeline into DVC stages, from processing the data to training and evaluating the model.
- Tracked the parameters and metrics of each experiment, to compare models and configurations.
- Combined DVC with Docker to keep the same dependencies on every machine.

### Results

<figure><img src="/assets/images/experiments-DVC.png" alt="Diagram of the pipeline. An experiment tracked with DVC goes from the data to a trained model, its metrics and its deployment. New data is integrated and the cycle starts again." width="1392" height="476"><figcaption>DVC tracks each experiment, from the data to the deployed model.</figcaption></figure>

- Every model could be traced back to the data, the code and the parameters that produced it.
- The team could go back to a previous version of the data and reproduce an experiment on a different machine.
- I presented this work at PyData NYC 2022 with [slides made in RISE](https://github.com/ojeda-e/dvc-dd-pipelines).
- The team behind DVC later shared [the talk](https://youtu.be/XPawEJRGr9c) on their own channel!
