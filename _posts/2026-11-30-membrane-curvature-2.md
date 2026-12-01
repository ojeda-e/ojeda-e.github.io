---
title: "A hands-on tour of MembraneCurvature 2.0.0"
tags:
    - MD Simulations
    - Python
permalink: /blog/membrane-curvature-v2/
description: "MembraneCurvature 2.0.0 is out! See what changed since the first versions, with interactive widgets to explore how surfaces and curvature are calculated."
---

The latest version of MembraneCurvature is out with new methods to derive surfaces and calculate curvature!

---

[MembraneCurvature](https://github.com/MDAnalysis/membrane-curvature) started as my [Google Summer of Code](_posts/2021-08-20-GSoC-journey-summary.md) project with [MDAnalysis](https://www.mdanalysis.org/). The goal was to calculate the mean and Gaussian curvature of lipid membranes from Molecular Dynamics (MD) simulations.<sidenote role="note" style="--note-top: 50%"><img src="/assets/images/membrane-curvature-2/gsoc-mdanalysis.svg" alt="Logos of Google Summer of Code and MDAnalysis." title="MDAnalysis logo by Christian Beckstein, CC BY-ND 3.0" width="160" height="80"></sidenote>

For a mathematical surface, curvature follows directly from differential geometry. However, for a membrane in an MD simulation, the result also depends on how a surface of interest is derived. Until now, MembraneCurvature had a single method to do it, and with low sampling, parts of the curvature map could be undefined. In [v2.0.0](https://github.com/MDAnalysis/membrane-curvature/releases/tag/v2.0.0), we added two methods that overcome this limitation while keeping the calculations fast, and other features that reduce noise and edge artifacts in the curvature maps.

## From atoms to curvature

Curvature tells us how much a surface deviates from a plane at each point. That's relatively straightforward to calculate, until we open a simulation and there is no surface in it, only atoms. We have to build one, and the first decision is which atoms represent the membrane. As I described in one of my [first posts](_posts/2021-06-22-The_project.md), surfaces are usually defined by the lipid headgroups of each leaflet. Lipids that flip-flop, such as cholesterol, should be excluded, since we can't assign them to a single leaflet throughout the trajectory.

Once we have decided which lipids to include, their headgroups become our atoms of reference. Since the beginning, MembraneCurvature has had the parameter `select` to define them, and the package then derives a surface from that selection. For example, the widget below shows each step on a POPC:POPE:CHOL membrane from the [test files](https://github.com/MDAnalysis/membrane-curvature/tree/v2.0.0/membrane_curvature/data) of the package, using the phosphate beads (`PO4`) of the upper leaflet:

{% selection_lab data="membrane-snapshot" %}{% endselection_lab %}

### The challenge of empty bins

In the last step of the widget, the surface is a grid, and the height of each bin is the average height of the atoms of reference inside it. This is how the first version of the package (v1) derived surfaces. Although this approach is fast and simple, it also brings some challenges. When the grid is too fine, or there are too few lipids, some bins have no atoms in them, and therefore no defined height.

<figure><sidenote role="note" style="--note-top: 13%">Change the number of lipids or bins.</sidenote><sidenote role="note" style="--note-top: 27%">You can also add a protein.</sidenote><sidenote role="note" style="--note-top: 52%">Each dot is a lipid.</sidenote><sidenote role="note" style="--note-top: 85%">Compare the gaps in the surface with the ones in mean and Gaussian curvature.</sidenote>{% sampling_lab %} {% endsampling_lab %}</figure>

With 500 lipids and 10 bins per side, a single empty bin in the surface leaves nine undefined in mean and Gaussian curvature. **Why are there more undefined bins in the curvature maps?**

The answer starts with the definition of curvature, which depends on the derivatives of the surface. If $z(x, y)$ is the height of the surface at each point, mean curvature $H$ and Gaussian curvature $K$ are given by the Monge gauge formulas:

{% math %}H = \frac{(1 + z_x^2) z_{yy} + (1 + z_y^2) z_{xx} - 2 z_x z_y z_{xy}}{2 (1 + z_x^2 + z_y^2)^{3/2}}{% endmath %}

{% math %}K = \frac{z_{xx} z_{yy} - z_{xy}^2}{(1 + z_x^2 + z_y^2)^2}{% endmath %}

where the subscripts are partial derivatives, which measure how a function changes along one direction while the other stays fixed. For example, $z_x$ is the rate at which the height changes along $x$, and $z_{xx}$ is how fast that rate itself changes.

On a grid, there is no equation to differentiate. For that reason, in v1 we estimated these derivatives with [finite differences](https://en.wikipedia.org/wiki/Finite_difference). In each bin, this method takes the difference in height between the two neighbours along one direction, and divides it by the distance between them.

<figure><img src="/assets/images/membrane-curvature-2/gap-growth.svg" alt="Three grids of 5 by 5 bins, from top to bottom. The surface has one empty bin, with arrows to its four neighbours, labelled i+1, i-1, j+1 and j-1, and the sides of a bin marked as Δx and Δy. The first derivative in x is undefined in the neighbours on its left and right, and the one in y in those above and below. With the second derivatives, the undefined bins form a diamond of 13, each labelled with its undefined derivatives. The columns of the last two grids are labelled from i-2 to i+2, and the rows from j+2 to j-2. Next to each grid, the list of its undefined terms. Next to the last two, also the finite differences for the first derivative in x and for the mixed derivative in x and y, each with an arrow to its undefined term." width="473" height="612"><sidenote role="note">Low sampling may result in empty bins in the surface.</sidenote><sidenote role="note">If one of the neighbours is empty, the derivative is undefined too.</sidenote><sidenote role="note">Second derivatives repeat the process, and the gap grows again.</sidenote><figcaption>Finite differences propagate the undefined height of an empty bin to the derivatives in the surrounding bins, and therefore to the curvature maps.</figcaption></figure>

That's why a few empty bins can leave a large part of a curvature map undefined. The gaps come from averaging the atoms bin by bin, and that is only one way to derive a surface. In v2.0.0, we kept it and added two more. One gives each point of the grid the height of its nearest lipid, and the other fits a smooth surface to all the atoms of reference at once. Neither of them leaves bins undefined!

## The three surface methods

The method is set with the parameter `surface_method`. The three options differ in how the height of the surface is obtained, and in how they calculate its derivatives:

<figure>

| Method | Height of the surface | Derivatives | Empty bins? |
|---|---|---|---|
| `binning` | The average height of the atoms in each bin | Numerical | Yes |
| `binning_nearest` | The height of the nearest lipid | Numerical | No |
| `fourier` | A smooth, periodic series fitted to the atoms | Analytic | No |

<sidenote role="note" style="--note-top: 62.5%">
New in v2.0.0.</sidenote><sidenote role="note" style="--note-top: 87.5%">New in v2.0.0, <br> default method.</sidenote></figure>

### Binning method

The binning method divides the simulation box into a grid. Each cell of the grid is a bin, and its height is the average height of the atoms of reference that fall inside it. The derivatives are then estimated with finite differences by comparing the heights of the neighbouring bins.

<figure><img src="/assets/images/membrane-curvature-2/binning.svg" alt="Three steps from left to right. Atoms of reference in a box of sides Lx and Ly, the same atoms on a grid of n_x_bins by n_y_bins, and the grid coloured by the average height of each bin, with three empty bins in grey." width="876" height="320"><figcaption>The <code>binning</code> method. Each bin takes the average height of the atoms inside it. Bins with no atoms are shown in grey.</figcaption></figure>

The advantage of this method is that it is simple, and every value comes from atoms that are really in that bin. However, a bin with no atoms has no height, and that is where the undefined values come from.

<details>
<summary>Show code snippet</summary>
<sidenote role="note" style="--code-line: 5.5">The next snippets reuse <code>universe</code> and <code>upper_leaflet</code>.</sidenote><sidenote role="note" style="--code-line: 11">Pass <code>surface_method=<wbr>'binning'</code> and the number of bins in each dimension.</sidenote>

```python
import MDAnalysis as mda
from membrane_curvature.base import MembraneCurvature
from membrane_curvature.tests.datafiles import MEMB_GRO, MEMB_XTC

universe = mda.Universe(MEMB_GRO, MEMB_XTC)
upper_leaflet = 'resid 103-1023 and name PO4'

curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='binning',
    n_x_bins=12,
    n_y_bins=12,
).run()

surface = curvature.results.average_z_surface
mean_curvature = curvature.results.average_mean
gaussian_curvature = curvature.results.average_gaussian
```

</details>

### Binning nearest method

The binning nearest method also uses a grid, but it asks a different question. Instead of averaging the atoms inside each bin, it looks for the lipid that is closest to each grid point and takes its height. There is always a nearest lipid, and therefore there are no empty bins.

<figure><img src="/assets/images/membrane-curvature-2/binning-nearest.svg" alt="Three steps from left to right. Grid points at the corners of the bins, a line from each grid point to its nearest lipid, and the grid coloured by the height of that lipid, with no empty bins." width="876" height="320"><figcaption>The <code>binning_nearest</code> method. The grid points are at the lower left corner of each bin, and each bin takes the height of the lipid nearest to its grid point.</figcaption></figure>

What happens when the grid is finer than the distance between lipids? Several neighbouring points share the same nearest lipid, and they all take the same height. The surface is then flat around each lipid and changes suddenly halfway to the next one. Those sharp steps are amplified when we calculate curvature.

<details>
<summary>Show code snippet</summary>
<sidenote role="note" style="--code-line: 4">Only <code>surface_method</code> changes.</sidenote>

```python
curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='binning_nearest',
    n_x_bins=12,
    n_y_bins=12,
).run()
```

</details>

### Fourier method (default)

Last but not least, we have the Fourier method, which doesn't assign heights bin by bin. Instead, it describes the whole membrane as a sum of sine and cosine functions, called Fourier modes, and finds the combination of waves that best fits the heights of all the atoms of reference at once. The waves repeat at the edges of the simulation box. Hence, the surface is consistent with periodic boundary conditions.

<figure><img src="/assets/images/membrane-curvature-2/fourier.svg" alt="Three steps from left to right. The same atoms of reference, nine small maps with a constant and eight sine and cosine waves in different directions, and the smooth fitted surface with no empty areas." width="876" height="320"><sidenote role="note">For simplicity, this example uses <code>fourier_m=1</code> and <code>fourier_n=1</code>, which gives a constant and eight waves.</sidenote><figcaption>The <code>fourier</code> method. The fit finds how much of each mode to add, and the resulting surface has a height everywhere.</figcaption></figure>

This has an important consequence for curvature. Since we know the equation of the fitted surface, we also know the equations of its derivatives. There is no need to estimate them by comparing neighbouring bins, and an area with no lipids doesn't leave a hole in the map. Keep in mind that, in those areas, the values come from the fitted waves and not from atoms.

The level of detail depends on how many waves we include. This is controlled by `fourier_m` and `fourier_n`, the maximum number of wavelengths that fit along each side of the box, in $x$ and $y$ respectively. The default is 2 for both, which means 25 parameters to fit. The selection needs at least as many atoms as parameters. Otherwise, MembraneCurvature raises an error and suggests the maximum number of modes for your selection.

<details>
<summary>Show code snippet</summary>
<sidenote role="note" style="--code-line: 5">These are the default values, users can omit them.</sidenote>

```python
curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='fourier',  # default
    fourier_m=2,  # default
    fourier_n=2,  # default
).run()
```

</details>

For more details on how to choose the number of modes, check the [tutorials](https://mdanalysismembrane-curvature.readthedocs.io/en/latest/source/pages/Tutorials.html).

## Comparing the methods

Now that we know how each method derives a surface, we can compare them. We start with a real simulation, and then we use a reference surface with known curvature.

### On a real simulation

For the real simulation, we used another of the test systems included in the package: a membrane of POPC, POPE and cholesterol, with the ABCA1 transporter embedded in the centre of the membrane.

As atoms of reference, we selected the phosphate beads of the upper leaflet and excluded cholesterol. These are the maps of mean curvature we obtained with each method. Choose a finer grid to see how they change:

<figure><sidenote role="note" style="--note-top: 50%">See comprehensive results of curvature in ABCA1 in our <a href="https://doi.org/10.64898/2026.11.25.769279">preprint</a>.</sidenote>{% curvature_maps data="abca1-maps" %}
<span data-grid="10">The binning map has undefined bins in the centre, where the protein is.</span>
<span data-grid="15">With smaller bins, the undefined area around the protein is twice as large.</span>
<span data-grid="20">Now there are bins without lipids across the whole membrane, and each of them makes its neighbours undefined too.</span>
<span data-grid="25">There is almost nothing left of the binning map. The other two methods still have a value in every bin.</span>
The strongest curvature in each map is a simple way to see how much it changes with the grid.
{% endcurvature_maps %}</figure>

With a fine grid, the `binning` method leaves almost nothing of the map. The other two methods, `fourier` and `binning_nearest`, have a value in every bin, even in the area of the protein, where there are no lipids. There, `fourier` follows the fitted waves, and `binning_nearest` takes the height of the closest lipids. As a result, their maps are not the same. For the `fourier` method, the strongest curvature stays at 1.0 or 1.1 × 10<sup>−2</sup> Å<sup>−1</sup> from 10 to 25 bins. This is expected, because the surface is fitted to the atoms and not to the bins. The grid only determines where we evaluate the surface, not how we derive it.

The `binning_nearest` method tells a different story. Its strongest curvature goes from 1.7 × 10<sup>−2</sup> Å<sup>−1</sup> with 10 bins to 5.2 × 10<sup>−2</sup> Å<sup>−1</sup> with 25 bins. The membrane is the same in all cases. What changes is the grid: the steps between neighbouring lipids stay as high as before, but they now happen over a shorter distance. This visualization suggests something key: a map with no undefined values is not always a map we can trust.

### On a surface with known curvature

The comparison above shows that the methods disagree, but it can't tell us which one is closer to the truth. In a real membrane, we don't know the right answer. For that reason, we also compare the methods on a reference surface, defined by an equation. Its curvature is known exactly. We place lipids on it, shown as dots on the first map. Each method only sees the dots, and we can compare what it derives with the surface we started from.

{% surface_lab %}The error compares each map with the reference surface, ignoring undefined bins. Fourier uses two modes in each direction, as in the package.{% endsurface_lab %}

A good place to start is to switch from surface to mean curvature. The surfaces from the three methods look similar, but their curvature maps don't. The error is now around 50% for the two binning methods, and only 5% for Fourier.

Next, try to increase the number of bins to 20. The binning method loses almost all its curvature map, because each derivative needs the neighbouring bins. Binning nearest keeps a value in every bin, but the error of its mean curvature goes up to 91%. With Fourier, the error stays the same.

Can we solve this with more lipids? Go back to 12 bins and increase the lipids to 1000. The undefined bins disappear, but the error of the binning method in mean curvature is still 44%. Filling the gaps is not enough when the derivatives are estimated from the grid.

Keep in mind that this reference surface is made of the same kind of waves that the Fourier method uses, and the comparison is in its favour.

## Average over frames or average surface?

The surface method is not the only choice we have to make. In MembraneCurvature v2.0.0, we also added a second way to obtain an average curvature map. Users can choose between the two with the parameter `curvature_on`, available for the three methods.

By default, `curvature_on='per_frame'` calculates curvature for every frame, and then averages those values over the trajectory. This preserves the contribution of thermal fluctuations, the constant movement of the membrane from one frame to the next.

With `curvature_on='average_surface'`, the order is the opposite. The surfaces are averaged first, and curvature is calculated once from that average surface. As a result, fluctuations are reduced, and the map emphasizes the features that persist over time.

<figure><img src="/assets/images/membrane-curvature-2/curvature-order.svg" alt="Two rows that start from the same surfaces, one per frame. With per_frame, there is one curvature map for each surface, and then their average. With average_surface, there is one average surface, and then its curvature map." width="876" height="450"><figcaption>The two options start from the same surfaces, and what changes is the order of the steps. With <code>per_frame</code>, the average comes last. With <code>average_surface</code>, it comes first.</figcaption></figure>

<details>
<summary>Show code snippet</summary>
<sidenote role="note" style="--code-line: 4">Pass <code>curvature_on</code> to use the average surface. The default is <code>per_frame</code>.</sidenote>

```python
curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    curvature_on='average_surface',
).run()
```

</details>

In the membrane of the first widget, with a short trajectory of 11 frames, both options give almost the same mean curvature. Gaussian curvature is more sensitive to the fluctuations of the membrane, and it already changes noticeably.

## More new features

The binning methods also have new options in v2.0.0. They deal with the edges of the grid, the noise in the surface, and the area that the grid covers. With Fourier we don't need them, because the fitted surface is already smooth and periodic.

### Padding the edges

To estimate the derivatives in a bin, we need its neighbours. What happens at the edges of the grid, where some of them are missing? The derivatives are less accurate there, and the artifacts are particularly visible in Gaussian curvature. With `padding=True`, MembraneCurvature uses the periodicity of the simulation box to add a border of extra bins around the grid. Once curvature is calculated, the border is removed.

The width of the border is set with `edge_pad_bins`, the number of bins added on each side. In the widget below, the square marks the original grid, and you can change the border around it to see what happens at the edges:

{% padding_lab %}This reference surface has exact heights and 20 bins per side. Any error comes only from the numerical derivatives. The edges are the two outer rows of bins on each side.{% endpadding_lab %}

<details>
<summary>Show code snippet</summary>
<sidenote role="note" style="--code-line: 7.5">Set both <code>padding</code> and <code>edge_pad_bins</code> to add the border.</sidenote>

```python
curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='binning_nearest',
    n_x_bins=12,
    n_y_bins=12,
    padding=True,
    edge_pad_bins=2,
).run()
```

</details>

The default border is 2 bins, and it is usually enough, because the derivatives in each bin depend on values up to two bins away. In the membrane of the snippet, a border of 3 bins gives exactly the same map. Note that padding is only available for orthorhombic boxes.

### Filtering the noise

The sharp steps between bins can also be reduced with `fft_filter`, which removes the shortest waves from the average surface and keeps its overall shape. With `fft_filter='auto'`, MembraneCurvature keeps the waves of at least four bins. Choose a filter to see the shortest wave it keeps, and how the surface and its mean curvature change:

{% filter_lab %}The surface comes from the binning nearest method, with 500 lipids and 16 bins per side. The error compares each map with the reference surface, whose mean curvature is on the right.{% endfilter_lab %}

Where does this limit come from? The shortest wave that a grid can describe is two bins long, and its wavenumber is known as the Nyquist magnitude. A wave of four bins is twice as long, and its wavenumber is half of that value. This is the limit that `'auto'` uses. To set a different one, we can calculate the Nyquist magnitude from the width of the bins with the function `nyquist_q`.

<details>
<summary>Show code snippet</summary>
<sidenote role="note" style="--code-line: 13">Keep only the waves of at least eight bins.</sidenote>

```python
from membrane_curvature import nyquist_q

n_bins = 12
dx = universe.dimensions[0] / n_bins
dy = universe.dimensions[1] / n_bins

curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='binning_nearest',
    n_x_bins=n_bins,
    n_y_bins=n_bins,
    fft_filter={'q': (0, 0.25 * nyquist_q(dx, dy))},
).run()
```

</details>

The limit we choose has a direct effect on curvature. In the membrane of the snippet, the strongest mean curvature is 6 × 10<sup>−3</sup> Å<sup>−1</sup> without a filter, 3 × 10<sup>−3</sup> Å<sup>−1</sup> with `'auto'`, and 2 × 10<sup>−3</sup> Å<sup>−1</sup> if we only keep the waves of at least eight bins. A filter that is too strong can also remove real curvature, as happens in the reference surface with 8 bins. For this reason, we recommend starting with `'auto'`. Keep in mind that, when a filter is used, curvature is calculated from the average surface unless we set `curvature_on='per_frame'`. In that case, the filter only changes the average surface, and curvature is not filtered.

### Choosing the area of the grid

The last option, `grid_origin`, only has an effect with `binning_nearest`. By default, `grid_origin='box'` and the grid covers the whole simulation box. Since every bin takes the height of its nearest lipid, an area of the box without membrane gets a height too. With `grid_origin='lipid_bbox'`, the grid only covers the rectangle that contains the selected lipids in each frame. This option can't be combined with `padding` or `fft_filter`.

## Upgrading from v1

If you already use MembraneCurvature, there is one change to keep in mind. In v1, surfaces were always derived with binning. In v2.0.0, the default is Fourier, and we suggest starting with it because the fitted surface doesn't depend on the grid and has a height everywhere. This means that the same script will give you a different curvature map after upgrading. To keep the method you had in v1, set `surface_method='binning'`:

```python
curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='binning',
    n_x_bins=12,
    n_y_bins=12,
).run()
```

The same applies to scripts with `wrap=True`. This option is only valid with the binning method, and v2.0.0 raises an error if you use it with the other two. Fourier and binning nearest don't need it, because they already take periodic boundary conditions into account.

To upgrade, run:

```bash
pip install --upgrade membrane-curvature
```

## Try it out!

For more details, the [Algorithm page](https://mdanalysismembrane-curvature.readthedocs.io/en/latest/source/pages/Algorithm.html) describes each method step by step, including optional padding and filtering for the binning methods. The [tutorials](https://mdanalysismembrane-curvature.readthedocs.io/en/latest/source/pages/Tutorials.html) cover membrane-only and membrane-protein systems, with nice visualizations!

If you try MembraneCurvature and something looks off, please [open an issue](https://github.com/MDAnalysis/membrane-curvature/issues). It helps more than you think!
