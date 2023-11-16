---
title: "Screening the Enamine Real Database at Recursion"
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/ml-engineering/36b-compound-virtual-screening.html
hide: true
public-announcement: https://ir.recursion.com/news-releases/news-release-details/recursion-bridges-protein-and-chemical-space-massive-protein
blog-post: /blog/36b-compound-screening/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_breaking-biotech-artificialintelligence-activity-7094768470088695808-5ZG0
year: 2023
card_title: "36-billion compound virtual screening"
cover: assets/images/covers/36b-compound-virtual-screening.jpg
description: "Optimizing a neural network on GPUs to screen 36 billion molecules against 15,000 human proteins."
---

In May 2023, Recursion acquired Cyclica, the company where I was working as a computational scientist. Soon after, the company organized us in different teams and set a 90-day plan with a bold target: to screen [Enamine](https://enamine.net/)'s REAL Space, one of the largest virtual libraries of compounds with 36 billion molecules, using MatchMaker, Cyclica's deep learning model. MatchMaker was trained on about 4 million drug-target interactions (DTI) mapped onto 3D protein structures. Given a molecule and a protein pocket, it predicts whether they bind or not.

The goal was to identify which molecules are likely to bind to a protein, before anyone makes them in a lab. This screen was much larger and more computationally expensive than any I had run before, and we had 90 days to make it possible. My task was to answer: how can we make MatchMaker run fast and reliably enough to screen all 36 billion molecules on time? I ran the tests on BioHive-1, Recursion's supercomputer, and the final screen ran on [NVIDIA DGX Cloud](https://www.nvidia.com/en-us/data-center/dgx-cloud/).

### Tools and methods

- MatchMaker.
- PyTorch.
- [BioHive-1](https://www.top500.org/system/179939/), with [NVIDIA DGX A100](https://docs.nvidia.com/dgx/dgxa100-user-guide/introduction-to-dgxa100.html) GPUs.
- SLURM

### What did I do?

- Benchmarked MatchMaker inference with different GPU configurations on BioHive-1.
- Tested mixed precision, which uses numbers with fewer bits to make the calculations faster.
- Tuned the batch sizes to get more predictions out of each GPU.
- Monitored the memory to make sure that long runs could finish reliably.
- Celebrated in a [LinkedIn post](https://www.linkedin.com/posts/estefania-ojeda_breaking-biotech-artificialintelligence-activity-7094768470088695808-5ZG0)! 🎉

### Results

<figure><img src="/assets/images/enamine-x.jpg" alt="Diagram of the screen. MatchMaker, a deep learning engine, takes more than 15 thousand protein structures predicted by AlphaFold2 and more than 36 billion molecules from REAL Space, and predicts 2.8 quadrillion pairs of molecules and targets." width="800" height="470"><figcaption>Original image from <a href="https://x.com/EnamineLtd/status/1689160344709558272">Enamine's X account</a>.</figcaption></figure>

- Over 2.8 quadrillion pairs evaluated: 36 billion molecules against more than 80,000 potential binding pockets in 15,000 human proteins.
- The predictions were ready within 90 days of the acquisition, and within 30 days of starting the collaboration with NVIDIA.
- In 2025, Recursion and Enamine released [ten libraries of compounds](https://enamine.net/news-press-releases/press-releases/recursion-and-enamine-release-new-ai-enabled-targeted-compound-libraries) for 100 drug targets, selected with AI from the same REAL Space.
