---
title: Google Summer of Code with MDAnalysis
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/software-development/gsoc-mdanalysis/
hide: true
project-description: https://summerofcode.withgoogle.com/archive/2021/projects/5740558735114240
blog-post: /blog/GSoC-journey-summary/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_mdanalysis-opensource-opensourcesoftware-activity-6844323261501845504-WRCJ
github: https://github.com/MDAnalysis/membrane-curvature
year: 2021
card_title: "Scientific Software"
cover: assets/images/covers/gsoc-mdanalysis.jpg
description: "An open-source package to calculate curvature from MD Simulations with MDAnalysis."
---

During my PhD in the [Biocomputing Group](https://ucalgary.ca/biocomputing/home) at the University of Calgary, I wrote some code to calculate the curvature of biological membranes from molecular dynamics (MD) simulations. There were many tools to analyze MD simulations, but it was hard to find one for curvature that was easy to use, well documented and actively maintained.

I wanted to share mine with the wider MD community, and Google Summer of Code with [MDAnalysis](https://www.mdanalysis.org/), an open-source Python library to analyze simulations, was the opportunity to do it.

### Tools and methods

- Scientific libraries: NumPy, MDAnalysis.
- Testing libraries: Pytest, Codecov.
- Continuous Integration: GitHub Actions.
- Documentation libraries: Sphinx.

### What did I do?

- Developed the [algorithm](https://membrane-curvature.readthedocs.io/en/latest/source/pages/Algorithm.html) that derives a surface from the atoms of a membrane and calculates its mean and Gaussian curvature.
- Refactored my original code into small functions, each one with its own tests following best practices in software engineering.
- Built the analysis on top of the MDAnalysis `AnalysisBase` class, which makes it possible to analyze every frame of a simulation and average the results.
- Wrote technical [documentation](https://membrane-curvature.readthedocs.io/en/latest/) and two [tutorials](https://membrane-curvature.readthedocs.io/en/latest/source/pages/Tutorials.html), one for a membrane on its own and one for a membrane with a protein.

### Results

<figure><img src="/assets/images/results.png" alt="Three maps of the upper leaflet of a membrane, from left to right: the height of the surface, its mean curvature and its Gaussian curvature." width="2100" height="890" style="background: #222629; border-radius: var(--radius)"><figcaption>Average surface, mean curvature and Gaussian curvature of a membrane, calculated with MembraneCurvature.</figcaption></figure>

- MembraneCurvature v0.0.1 released as an open-source package, using MDAnalysis as the main dependency.
- Installation available with `conda` and `pip`.
- Users can calculate curvature from an MD simulation in less than 10 lines of code.
- The test suite reached 100% code coverage during the summer.
- Comprehensive documentation and tutorials.
