---
title: "Progress Dashboard with Looker Studio"
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/data-visualization/looker-dashboard/
hide: true
project-link: https://lookerstudio.google.com/s/jV7zOZWwnHg
blog-post: /blog/looker-dashboard/
year: 2025
cover: assets/images/covers/looker-dashboard.jpg
description: "An interactive dashboard to track my progress at the gym with Looker Studio and Cloud SQL."
---

When I started going to the gym regularly, I tracked my workouts in a notebook: exercises, sets, reps and weights, all handwritten, week after week. It was fine for a while, but I realized that I had a lot of data that I couldn't really use. I could read each entry, but I couldn't see any patterns.

My trainer and I wanted to use that data to adjust my routine. For example, which exercises show the most progress? Do I perform better on certain days? A notebook is great for recording and terrible for answering questions like these. Then I asked myself: how could I turn it into something that we can both open and explore, without writing any code?

### Tools and methods
- [Looker Studio](https://docs.cloud.google.com/looker/docs/studio)
- Google Cloud SQL
- SQL
- Google Sheets, for the first version

### What did I do?
- Moved my notes from the notebook to a spreadsheet, to find out which data was worth tracking.
- Designed a database in Cloud SQL with three connected tables: workouts, exercises and sets.
- Wrote the SQL queries that turn the raw logs into metrics, such as the total weight lifted in each session.
- Connected the database to Looker Studio and built the charts, with filters to explore a period of time or a specific exercise.

### Results

<figure><img src="/assets/images/04-11-2025/row-machine-1.png" alt="Bar chart from the dashboard with the sets, reps and weight of the seated row machine in six sessions. The weight goes from 33 pounds on September 16 to 55 pounds on November 4, 2025." width="1198" height="840" style="max-width: min(100%, 26rem)"><figcaption>My progress on the seated row machine, from 33 to 55 lb in seven weeks.</figcaption></figure>

- My trainer and I can answer a question like "how has your squat improved over the last month?" in a few clicks.
- The dashboard shows how close I am to my goal: twice as many lower body workouts as upper body ones.
- It is [open to anyone](https://lookerstudio.google.com/s/jV7zOZWwnHg), and new workouts appear without changing the charts.

Looker Studio keeps a copy of the data to load faster, and sometimes I have to refresh it by hand to see the latest workout.
