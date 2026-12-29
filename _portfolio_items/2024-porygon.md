---
title: "Porygon: From a Registered Model to a Prediction"
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/ml-engineering/porygon/
hide: true
blog-post: /blog/mole-admet/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_ai-machinelearning-drugdiscovery-activity-7217196395261304832-2aU8
youtube: https://www.youtube.com/watch?v=Te02lHSsxr4
year: 2024
card_title: "Porygon"
cover: assets/images/covers/porygon.jpg
description: "A model catalogue and deployer to run drug discovery models in four lines of code."
---

At Recursion, we trained models to predict the ADMET properties of a molecule: absorption, distribution, metabolism, excretion and toxicity. They tell us, for example, if a molecule is toxic or how fast the body eliminates it. These properties are fundamental in early drug discovery, because a molecule that binds to its target can still fail as a drug if it is toxic or if the body eliminates it too fast.

However, a trained model is not very useful until someone can run it. For each one, we had to build a container, deploy it and create an endpoint. After that, medicinal chemists who needed the predictions had to know that the model existed, what it was trained on and how to call it.

In October 2023, I started Porygon to take care of those steps, as a model catalogue and a deployer in one. The name comes from [Porygon](https://bulbapedia.bulbagarden.net/wiki/Porygon_%28Pok%C3%A9mon%29), a Pokémon made completely out of code. It also has vertexes, which made it a good match for Vertex AI, the platform we were using. With Porygon, we could go from a registered model to a prediction with as little work as possible, while keeping it clean for the end users (medicinal chemists).

### Tools and methods

- Python and Docker
- GitHub Actions and Codefresh
- Weights & Biases
- Vertex AI, and later Anyscale

### What did I do?

- Built the CI/CD with GitHub Actions and Codefresh to register a model from Weights & Biases and deploy it to Vertex AI. To start it, a data scientist only had to fill in a form in a GitHub issue.
- Created a model catalogue, with a page for each model that explains what it predicts, its training data, its performance and how to run it.
- Designed the Predictorium, the part of Porygon where predictions happen, as in an auditorium or a planetarium. It is one function that runs any model in the catalogue, for a few molecules or for a full file.
- Moved the predictions from Vertex AI to [Anyscale](/portfolio/ml-engineering/) behind that same function.

### Results

- A prediction takes four lines of code, without knowing where the model is deployed.
- More than 15 models in one catalogue, all documented in the same way.
- To move from Vertex AI to Anyscale, users only had to change one parameter.
