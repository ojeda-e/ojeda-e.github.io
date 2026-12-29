---
title: "Predicting ADMET Properties with MolE"
categories:
    - Blog
tags:
    - ML/AI
    - Recursion
    - Transformers
layout: post
permalink: /blog/mole-admet/
---

How a model that has seen 842 million molecules learns a new property from a few hundred.

---

My interest in toxicity started during my PhD, with hERG, a channel in the heart that some drugs block by accident. Later, at Cyclica, I worked on drug-target interactions with [MatchMaker](/blog/36b-compound-screening/), a model that predicts if a molecule binds to a protein. After [Recursion](https://www.recursion.com/) acquired the company in 2023, the question changed again: what happens to a molecule once it is inside the body?

At Recursion, we worked mostly on ADME, the properties that describe how the body absorbs, distributes, transforms and eliminates a drug. The reason was the data. Our in-house experiments measured those properties, while for hERG we had mostly public data. At the time, our models for ADME and hERG were built on MolE, a foundation model for chemistry. I wrote before about [the pipeline we used to train them](/blog/fine-tuning-pipelines-anyscale/) and [the service that made them available](/blog/anyscale-services/). In this post, I go through the part in the middle: what these models predict, how MolE learns it, and how well it works.

The results I show come from the [MolE paper](https://www.nature.com/articles/s41467-024-53751-y) and from public datasets.

## Why do we care about ADMET?

A drug has to do more than bind to its target. It has to reach it, stay in the body long enough to work, and leave without causing damage. ADMET groups the properties that describe that journey:

- _Absorption:_ how much of the drug gets into the body, for example through the intestine.
- _Distribution:_ where it goes, for example if it crosses the blood-brain barrier.
- _Metabolism:_ how the body transforms it, mostly with a family of enzymes called CYP.
- _Excretion:_ how fast the body eliminates it.
- _Toxicity:_ if it causes damage, for example to the heart or the liver.

<figure><img src="/assets/images/mole-admet/admet-journey.svg" alt="The journey of a drug through absorption, distribution, metabolism, excretion and toxicity." width="1120" height="290"><figcaption>The five stages a drug goes through, in the order the letters of ADMET give them.</figcaption></figure>

A molecule that binds very well can still fail because of any of them. Measuring these properties takes time and material, and we can't do it for every molecule we have in mind. A model that predicts them helps to decide which molecules are worth making and testing first.

The difficulty is the data. The [ADMET benchmark](https://tdcommons.ai/benchmark/admet_group/overview/) of the Therapeutics Data Commons (TDC), a public collection of datasets for drug discovery, groups 22 of these tasks. The smallest one has only 475 molecules.<sidenote role="note" style="--note-top: 50%">That one is the liver injury dataset, which appears in the table below.</sidenote> How do we train a deep learning model with that?

## How does MolE read a molecule?

The answer is to learn chemistry first, and the property later. Before we get there, the model needs a way to read a molecule.

A common option is SMILES, which writes a molecule as a line of text. However, the same molecule can be written in several ways. MolE uses a graph instead, where the atoms are the nodes and the bonds connect them. For each atom, it receives a short description, such as its charge, its bonds and if it is part of a ring. It also receives the distance between each pair of atoms, counted in bonds.

With that input, MolE is pretrained in two steps:

1. _Chemistry._ Some atoms are hidden, and the model has to predict what surrounds each of them, up to two bonds away. This step doesn't need any measurement in the lab, which is why it could use about 842 million molecules.<sidenote role="note" style="--note-top: 50%">They come from ZINC20 and ExCAPE-DB, two public databases of molecules.</sidenote>
2. _Biology._ The model learns from about 456,000 molecules with known activity in 1,310 tasks from the ChEMBL database.

The two steps work better together. In a smaller version of the experiment, with 1.2 million molecules in the first step, each step on its own gave the best result in 2 of the 22 tasks. With both, it was 7.

There is a third ingredient. During the first step, the model also learns to predict which fragments the molecule contains. With the full 842 million molecules and both steps, that extra task takes the model from 6 of the 22 tasks to 10.

## From a foundation model to one property

After the pretraining, MolE knows about molecules in general, but it can't tell us if one of them is toxic. For that, we need fine-tuning: we take the pretrained model, add a small new part, called a prediction head, for the property we want to predict, and train it a bit more with a small dataset.

Let's look at two of them, one from excretion and one from toxicity.

_Half-life_ is the time the body needs to reduce the concentration of a drug by half. It tells us how long a drug acts, and the dataset has 667 drugs. Here the model predicts a number.

_hERG_ is the gene behind that channel in the heart, which is crucial for coordinating the heartbeat. A drug that blocks the channel can cause severe side effects, and it is better to know it early. The dataset has 648 drugs, and the model predicts if each one is a blocker or not.

Both datasets are divided by scaffold, the core structure of a molecule. This means that the model is tested on molecules with a different core from the ones it was trained on. It is a harder test, and a fairer one, because in drug discovery we usually ask about molecules that nobody has made before.<sidenote role="note" style="--note-top: 75%">With a random split, molecules that share a core would land on both sides, and the test would be easier.</sidenote>

For us, the difficult part was the data. There was public data for ADME, but it was spread across many places, from free databases like ChEMBL to paid ones like GOSTAR. In 2023, [a study from another company](https://pubmed.ncbi.nlm.nih.gov/37216672/) made this easier. The authors shared 3,521 molecules, tested in six ADME experiments under the same conditions. We used that dataset to train and validate our models, and then fine-tuned them with our in-house data.

Recursion also had an automated lab that could test about 750 molecules a week. That is a lot for a lab, but very little next to the millions of molecules we could choose from. This is where the models helped. Every week, the new results were used to train them again, and their predictions covered the molecules that nobody had tested.

## How well does it work?

In the paper, MolE was better than the best published result in 10 of the 22 tasks of the benchmark, as of September 2023. This is what happened with our two examples, and with one more of each kind:

| Property | Metric | Best before | MolE |
|---|---|---|---|
| Half-life | Spearman | 0.547 | 0.578 |
| Clearance (microsome) | Spearman | 0.625 | 0.632 |
| hERG | AUROC | 0.874 | 0.835 |
| Liver injury | AUROC | 0.925 | 0.852 |

{% benchmark_lab %}The same four tasks, drawn from zero. Switch groups to see the two that MolE leads and the two that it doesn't.{% endbenchmark_lab %}

In both metrics, 1 is a perfect score. Spearman tells us if the model puts the molecules in the right order, from the shortest half-life to the longest. AUROC tells us how often the model gives a higher score to a toxic molecule than to a safe one. For hERG, that is about 84 times out of 100.

The two groups went in opposite directions. MolE was the best in the three excretion tasks, and it didn't lead in any of the four toxicity tasks. The size of the data doesn't explain it, because the half-life and hERG datasets are almost the same size. The paper doesn't give a reason for it either.

There are two more things to keep in mind. Some of these improvements are small. For clearance, MolE gains 0.007, and its own spread across runs is 0.008. For half-life it gains 0.031, with a spread of 0.032. Both are close to the variation between training runs.<sidenote role="note" style="--note-top: 50%">Each result in the paper is the mean of five training runs, with its standard deviation.</sidenote>

Also, this field moves fast. By June 2024, other models had caught up, and MolE was still the best in 5 of the 22 tasks. In two of them, half-life and clearance, it was ahead by 0.002.

In our case, MolE worked well for ADME, where we could fine-tune it with our own experiments. For hERG, we fine-tuned it as a classifier with public data.

## From the model to the chemists

A good score in a benchmark doesn't help anyone if the model stays in a notebook. The people who needed these predictions were medicinal chemists, and they had to find the right model, know what it was trained on, and run it without thinking about servers. That's why I built [Porygon](/portfolio/ml-engineering/porygon/), a model catalogue and a deployer in one.

The chemists used the predictions for two things. The first one was to discard molecules that could block hERG, before spending time on them. The second one was to rank the rest, and decide which molecules to work on first.

If you want to try MolE yourself, the [code is public](https://github.com/recursionpharma/mole_public) for non-commercial use, and the TDC datasets can be downloaded with a few lines of Python.

## Take home message

With a foundation model, a few hundred molecules can be enough to train a useful model for a new property. It doesn't mean that it will be the best option for every property. Before choosing one, compare it with simpler models on the property you care about, and test it on molecules that are different from the ones it has seen.
