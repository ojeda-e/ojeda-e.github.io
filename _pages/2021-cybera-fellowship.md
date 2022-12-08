---
title: Data Science applied to the Sports Industry
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/data-science/cybera-fellowship/
hide: true
project-description: https://www.cybera.ca/data-science-fellowship-helps-companies-and-emerging-data-scientists-flourish/
blog-post: /blog/cybera-fellowship/
linkedin-post: https://www.linkedin.com/posts/estefania-ojeda_machinelearning-ai-datascience-activity-6837122065976451072-rXYN
year: 2021
card_title: "Data Science Fellowship"
cover: assets/images/covers/cybera-fellowship.jpg
description: "A first recommendation system to help young prospects find their best career path in the hockey leagues."
---

In 2021, I joined the Data Science Fellowship at [Cybera](https://www.cybera.ca/), a non-profit organization that runs the research and education network in Alberta, Canada. During the fellowship, I worked with HockeyAI, a local startup that had the goal of designing career plans for student athletes in hockey using Machine Learning.

Imagine you are 14 years old, you play in an under-15 league, and you want to reach the NHL. Given your age, your education and where you live, what are the possible paths to get there, and which one is the most likely?

The [EliteProspects](https://www.eliteprospects.com/) API has historical data of players who already made that choice. A career in hockey can be seen as a series of steps from one league to the next, which is what a [Markov Decision Process](https://en.wikipedia.org/wiki/Markov_decision_process) (MDP) describes: at each step, a player makes a move and gets a reward for it. Then the question was: could we learn from the careers of past players to estimate the chances of a new one, and recommend the next step?

### Tools and methods

- EDA & ML libraries: pandas, NumPy, scikit-learn
- Documentation libraries: Sphinx
- Markov Decision Processes
- EliteProspects API
- JupyterLab
- Docker

### What did I do?

- Automated the extraction and cleaning of 250,000 records from the EliteProspects API.
- Built the Markov model from scratch, without a library, with a class that calculates the probability of moving from one league to another, even when the leagues are not consecutive.
- Used those probabilities to estimate the chances of reaching the AHL or the NHL by a given age, based on the age, education and location of a player, and to compare the possible paths with the most likely ones.
- Designed a reward function that grows exponentially when a player moves to a higher league, and penalizes a move to a lower one.
- Documented the analysis and the model in four notebooks, with heatmaps to share the results with the HockeyAI team.

### Results

- A first model that combines transition probabilities and rewards to help recommend a career path for young athletes.
- The possible paths of a player could be compared with the most likely ones, based on what past players did.
- The probabilities could be calculated between any two groups of leagues, for example from college to professional.
