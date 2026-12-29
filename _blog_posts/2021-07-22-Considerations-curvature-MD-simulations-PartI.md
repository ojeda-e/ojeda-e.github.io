---
title:  "Membrane Curvature from MD Simulations: Considerations [Part I]"
categories:
    - Blog
tags:
    - Curvature
    - MD Simulations
layout: post
permalink: /blog/Considerations-curvature-MD-simulations-PartI.html
---

Some points to keep in mind to calculate membrane curvature from MD simulations.

---


Molecular Dynamics (MD) simulations are a powerful tool to study biological
systems at the molecular level of detail. Over the last decades, biomolecular
systems investigated via MD simulations have gained an incredibly high
complexity while extending to the microseconds and even millisecond time-scale.
The remarkable flexibility to reproduce realistic biomolecular systems, together
with the ability to perform analysis over long time scales while keeping track
of physico-chemical interactions, makes MD one of the most popular tools
across different fields of science and engineering.

<center>
<img src = "/assets/images/saddle.png" alt = "types_setup"
width = "650"/>
</center>

Lipid bilayers play a pivotal role in biological systems. By providing
specific biophysical properties, lipids confer structure and unique physical
properties to the bilayer [[1]]. Such physical properties strongly relate to their
biological function, and to make everything even more interesting, the
composition of each cellular membrane has evolved to optimize the functions
associated with it. This makes MD simulations of lipid bilayers, in broad
ranges of lipid composition and size, one of the most common MD setups in
biomolecular systems. 

However, biological membranes are not purely a lipid
barrier. They also contain up to 50% protein by mass (up to 50%!) [[2]]. Membrane
proteins are critical components in the biology of the cell. Several studies support
that interactions between proteins and their lipid environment may influence the
stability and function. This makes MD simulations of membrane-protein systems
a very common approach.

MD simulations produce high volumes of data that also require exhaustive
analysis and statistics. Since our main goal is to develop a tool to calculate
membrane curvature, we should look at the problem from different perspectives.
In the first part of this series, I will describe some important points to
consider when developing analysis tools to calculate membrane curvature from MD
simulations. 

Together with NumPy, the foundation of this cool `MembraneCurvature` tool is [MDAnalysis]. 
In the following considerations I will use the names of key data structures and concepts from
[MDAnalysis].

## Considerations (Part I)

In the most fundamental scenario, we have two possible MD simulations setups:

**1.1 Membrane only.** <br>
and <br>
**1.2 Membrane-protein.**

Simultaneously, in membrane-protein systems, we can identify two
types of setups:


**1.2.1. Protein with position restraints:** <br>
The protein is fixed: it neither translates nor rotates.

**1.2.2. Protein with no position restraints:** <br>
The protein diffuses in the lipid bilayer and is free to translate and rotate.

The figure below shows a diagram that summarizes the most common system setups in MD.

<figure><img src="/assets/images/curvature-considerations/setups.svg" alt="Flow diagram of the setups: membrane only (1.1), protein with position restraints (1.2.1) and protein without them (1.2.2)." width="780" height="448"></figure>

In one category, we can put together two types of setups: **1.1 Membrane only** 
systems and **1.2.1 Membrane protein systems and Protein with position restraints**. 

In both cases, we don't need further trajectory processing. Instead, what we
need is to treat all the atoms that fall outside the boundaries of our
simulation box in the `n_frames` of the trajectory. We can manage these 
jumpy atoms by using the [MDAnalysis.transformations.wrap].

This is a schematic example of what wrapped coordinates look like:

<figure><img src="/assets/images/curvature-considerations/wrapped-coordinates.svg" alt="Atoms outside the simulation box, on the right, move back inside on the left after wrapping the coordinates." width="560" height="184"></figure>

Then, when calculating membrane curvature in `mda.Universes` that comprise
membrane only (**case 1.1**), or a membrane with a fixed protein (**case 1.2.1**), 
we should derive surfaces using `atoms` of reference that fall in the
same unit cell. Here, we manage to get those "extra" atoms from out of the
simulation box, back in the same primary unit cell via
[MDAnalysis.transformations.wrap]. 

By wrapping coordinates and keeping all our atoms of reference, we will
guarantee two important features in our calculation of membrane curvature:

- More atoms of reference in the primary unit cell. In other words, the
  `AtomGroup` of reference used to derive the surface will have more `atoms`,
  and therefore the surface will be derived from a higher number of points. 
- As a consequence, our grid will be more populated. Fewer empty cells in the
  grid means we will avoid annoying `np.nans` and our gradients (curvature)
  won't be driven by undefined values.

Altogether, we will improve our sampling!


These considerations have been brought up during the development of the
[MDAnalysis] `MembraneCurvature` tool thanks to the active discussions with my
group of mentors. In the next post, I will discuss in detail the considerations
for the systems with proteins diffusing in the membrane.

Stay tuned for the second part!

---

References:

- [[1]] Bloom M, Evans E (1991) Q Rev Biophys 24: 293–397.
- [[2]] Alberts B. The Cell: A Molecular Approach. 2nd edition.

[GSoC]: https://summerofcode.withgoogle.com
[GSoC_project]: https://summerofcode.withgoogle.com/projects/#5098282306502656
[MDAnalysis]: https://github.com/MDAnalysis
[UserGuide]: https://userguide.mdanalysis.org/2.0.0-dev0/index.html
[MDAnalysis.transformations.wrap]: https://docs.mdanalysis.org/1.0.0/documentation_pages/transformations/wrap.html
[1]: https://doi.org/10.1017/s0033583500003735
[2]: https://www.ncbi.nlm.nih.gov/books/NBK9928/