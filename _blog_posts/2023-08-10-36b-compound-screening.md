---
title: "Scaling Screening Across 36 Billion Compounds"
categories:
    - Blog
tags:
    - ML/AI
    - Recursion
layout: post
permalink: /blog/36b-compound-screening/
---

After Recursion acquired Cyclica in May 2023, the company set a bold target: to screen the single largest virtual compound library to date. I was on the team that turned that goal into reality.

---

We leveraged [BioHive-1], Recursion’s supercomputer with NVIDIA A100 GPUs, to benchmark GPU configurations and optimize our MatchMaker inference, ultimately enabling us to rapidly predict drug-target interactions across Enamine’s REAL Space library at an unprecedented scale.

## What is MatchMaker?

At the heart of this effort is MatchMaker, a customized neural network that predicts whether a small molecule binds to a protein. It was trained on 4 million drug-target interactions (DTIs), sourced from bioactivity databases. Each DTI is mapped onto a binding pocket in a 3D structure of the protein. These structures come from experiments or are predicted via AlphaFold, and we stored them in our internal PSSB database.

For each pair, the model combines two descriptions:

- _The molecule:_ fingerprints, which encode its chemical structure, and physicochemical descriptors.
- _The protein:_ functional annotations, such as the ones in UniProt, and the properties of the binding pocket.

To learn the difference between binding and non-binding, the model also needs examples of pairs that don't bind. MatchMaker simulates them by shuffling the known pairs at random. In the version described in [this paper](https://doi.org/10.1021/acs.jcim.3c00082), there are 19 shuffled pairs for each real one. The same paper shows how MatchMaker helped to find a molecule that binds to DCAF1, a protein with no known ligands at the time.

MatchMaker predictions are pose-independent, which means that the model doesn't calculate how the molecule sits in the pocket. That's why it needs much less compute than docking, and why we could think of screening billions of molecules. However, it also means that we still need docking or simulations to study how a promising molecule binds.

To me, MatchMaker represents a powerful tool: coupling an extended DTI dataset with structural biology to bridge computational prediction and real-world binding relevance.

<div style="text-align: center;">
<img src="/assets/images/enamine-x.jpg" alt="enamine-x" width="450"/>
<figcaption style="font-style: italic; color: #666; margin-top: 8px;">Original image from <a href="https://x.com/EnamineLtd/status/1689160344709558272">Enamine's X account</a></figcaption>
</div>
<br>

## A Screen at Unmatched Scale

With this system in place, we screened 36 billion molecules from Enamine Ltd. against 15,000 human proteins. This covers more than 80,000 potential binding pockets! In total, this project aimed to screen over 2.8 quadrillion protein-ligand pairs. This is a milestone in drug discovery not just for its size, but for what it enables:

1. Enhanced Targeting: We can now prioritize ligands for nearly any human protein, setting up higher-resolution follow-ups using docking or simulations.
2. Improved Selectivity Forecasting: The ability to predict off-target interactions allows for early elimination of problematic compounds, hence helping reduce late-stage failures.
3. Smarter Hit Triage: With massive hit lists for every target, teams can filter using ADMET or other heuristics to select only the most viable candidates.
4. Faster FBDD: Predicted binders can be fragmented for use in Fragment-Based Drug Discovery pipelines, reducing synthetic overhead.

This level of scale and structural insight radically simplifies and accelerates many steps that traditionally required slow, expensive trial-and-error.


### Why this matters?

- Speed at scale. Our GPU-tuned MatchMaker runs orders of magnitude faster than docking tools, transforming how we prioritize compounds for experimental follow-up.
- Proteome‑wide reach. MatchMaker scans across the proteome, spotting opportunities that docking and chem‑centric screens might miss.
- From predictive to practical. Instead of sifting through billions of molecules, teams now get curated libraries that are not only promising computationally, but synthetically deliverable.
- We moved fast. Within 90 days of closing the Cyclica acquisition, and just 30 days after launching our NVIDIA collaboration, we generated this massive new data layer of predicted interactions.

### My contribution

I was responsible for benchmarking and tuning MatchMaker inference workloads on Recursion’s BioHive. I tested mixed-precision configurations, optimized batch sizes, and monitored memory usage to make sure MatchMaker could reliably screen the trillions of compounds we had in the Enamine database.

Working at the intersection of AI performance engineering and structure-based drug discovery showed me just how game-changing the combination of compute and science can be. By bringing MatchMaker’s structural DTI insights to 36 billion Enamine molecules and running it reliably on Biohive-1, I helped power a key milestone in the Drug Discovery pipeline at Recursion that closes the loop between virtual prediction and tangible, purchasable chemistry. This screen isn’t just about quantity: it’s about actionable, structure-aware prediction at a scale that changes what’s possible in early discovery. It’s a bold new chapter in discovery-driven biotech, and I’m proud to have been a part of it!

[Biohive-1]: https://www.top500.org/system/179939/