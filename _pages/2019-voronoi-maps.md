---
title: Voronoi maps
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/data-visualization/voronoi-maps/
hide: true
github: https://github.com/ojeda-e/OpenDataCalgary/
year: 2019
card_title: "Voronoi Maps"
cover: assets/images/covers/voronoi-maps.jpg
description: "Using Voronoi diagrams and open data to find the closest public library in Calgary."
---

During my PhD at the University of Calgary, I wanted to learn the Python packages used in Data Science, and this project was one of those things I did for fun. The City of Calgary has an [open data portal](https://www.calgary.ca/research/open-data.html), and I used it to check the closest public library. A Voronoi diagram is a good way to see it, because it divides the map into areas where every point is closest to the same library. 

Dividing a surface into areas like this is called tessellation. It was somehow related to my PhD topic, because tessellation is also used to study biological membranes.

### Tools and methods

- Scientific libraries: Pandas, SciPy, Smopy
- Data Visualization: Matplotlib, Polycollection
- Jupyter notebooks
- API data access

### What did I do?

- Data mining using Python packages to analyze databases.
- Developed a Voronoi-map-based algorithm to analyze data from The City of Calgary’s Open Data Portal.

### Results

<figure><img src="/assets/images/voronoi-maps/pipeline.svg" alt="Flow diagram. The library locations come from open data in a CSV file. pandas extracts the latitude and longitude, which are used in two steps: a Voronoi diagram with SciPy, and a map of the city with Smopy. Matplotlib combines both into a map of Calgary where each coloured area contains the points closest to one library." width="320" height="611" style="display: block; margin-inline: auto"><figcaption>Every point inside an area is closest to the library marked with a dot. Redrawn with the 21 locations published by the city in 2025. Contains information licensed under the <a href="https://data.calgary.ca/stories/s/u45n-7awa">Open Government Licence – City of Calgary</a>.</figcaption></figure>

- A map of Calgary divided into areas, one for each public library, drawn over OpenStreetMap.
- For any location in the city, the map shows which library is the closest.
- The library locations come from the City of Calgary's [Open Data](https://data.calgary.ca/) portal, which anyone can use.
