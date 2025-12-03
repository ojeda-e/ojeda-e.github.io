---
title: "Building a Scalable Prediction Service with Anyscale"
categories:
    - Blog
tags:
    - ML/AI
    - Recursion
layout: post
permalink: /blog/anyscale-services/
---

How we moved our models from Vertex AI to Anyscale without asking our users to learn a new tool.

---

At [Recursion](https://www.recursion.com/), my team trained models to predict the properties of a molecule, for example if it is toxic or how fast the body eliminates it. Training them was only half of the work. The other half was making them easy to use for people who didn't need to know anything about servers or containers. In this post, I go through how we built a service for those predictions, and what helped us when we had to change the platform underneath.

## One service, two kinds of users

Our users had very different needs. Some of them had a few molecules and wanted an answer right away. Others had libraries of 10 to 20 million molecules every two weeks, where the time of the whole job matters more than the time of each answer.

On top of that, chemical data is messy. Each molecule is written as a line of text, called [SMILES](https://en.wikipedia.org/wiki/Simplified_Molecular_Input_Line_Entry_System), and one bad line can make a prediction fail. In a file with millions of them, it is much better to catch it before the model runs.

Our first version ran on Vertex AI, and it worked well for many cases. However, we found [some limits](/blog/vertex-ai/) at our scale. When the company adopted [Anyscale](https://www.anyscale.com/), a platform built on [Ray](https://www.ray.io/), we decided to migrate. The question was: how do we change everything underneath without breaking the work of our users?

## A place for predictions

The answer was already in our library. I had built a tool called Porygon to deploy our models, and one part of it was the Predictorium. The name follows the same logic as auditorium or planetarium: it is the place where predictions happen.

The idea behind it is simple. Users say which model they want and give a list of molecules. Everything else is our problem. This is a simplified version of what a user would write, with generic names:

```python
from predictions import get_predictor

predictor = get_predictor(model="toxicity")
result = predictor.run(["CCO", "c1ccccc1"])
print(result.predictions)
```

There is no address of a server, no type of machine and no name of a platform. This is the key of the design, because everything that is not in those lines can change.

## What happens underneath?

When a user asks for a model, the Predictorium looks for it in a catalogue. Each model has an entry with its name, the group it belongs to and the kind of prediction it returns. If the model doesn't exist, the user knows right away. To add a new model we write a new entry, which takes less than 10 lines of code.

Then it chooses how to run the prediction. For a few molecules, it sends one request and waits for the answer. For a file, it splits the molecules into batches that fit in memory, and Anyscale processes them in parallel.

Both options are built on the same base class, which has everything they share: checking the input before it reaches the model, checking that the service is healthy, and returning the result in the same format. Because of this, a user who tries a model with two molecules already knows how to run it with two million.

The catalogue is also a set of pages for people. Each model has one, with what it predicts, the data it was trained on, how well it performs and an example to copy. This way, users can find a model and decide if it fits their problem before running it.

## Changing the platform

With this design, moving to Anyscale meant writing a new version of the part that talks to the platform. The catalogue, the checks and the function that users call stayed the same.

We didn't move everything at once. For a while, both platforms were available, and users could choose Anyscale with one extra parameter. Vertex AI was still the default while we migrated the models. Once they were ready, Anyscale took its place.

## What was still missing?

A service like this is never finished. We wanted dashboards to follow the response times and the failures of each model. We also wanted better error messages, for example to say which molecule is wrong and where, and a way to compare two versions of the same model with real traffic.

## Take home message

Platforms change, and ours did too. What helped us was keeping the platform behind a function that only asks for what the user knows: a model and a list of molecules.
