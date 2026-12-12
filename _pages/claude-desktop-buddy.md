---
title: Claude Desktop Buddy on the Classic M5StickC
categories:
  - Portfolio
layout: portfolio-post
permalink: /portfolio/claude-desktop-buddy/
year: 2026
portfolio_order: 1
card_title: "Claude Buddy on an M5StickC"
blog-post: /blog/claude-buddy-m5stick/
github: https://github.com/ojeda-e/claude-desktop-buddy-classic
cover: assets/images/covers/claude-desktop-buddy.jpg
description: "A port of Claude Desktop Buddy to the classic M5StickC: an ASCII pet that shows what Claude is doing and lets you approve its requests from a tiny screen."
---

[Claude Desktop Buddy](https://github.com/anthropics/claude-desktop-buddy) is an open-source firmware from Anthropic that turns a small device into a companion for Claude, with an ASCII pet that reacts to what Claude is doing. It was made for the [M5StickC Plus](https://docs.m5stack.com/en/core/m5stickc_plus). I ported it to the [classic M5StickC](https://docs.m5stack.com/en/core/m5stickc), which has a smaller screen and no buzzer.

<div markdown="1" style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0 2rem">
<div markdown="1" style="flex: 1 1 15rem">

### Tools and methods
- C++
- Arduino
- [PlatformIO](https://platformio.org/)
- M5StickC (ESP32)
- GitHub Actions
- ASCII art, drawn by hand

</div>
<figure style="margin: 2.35rem auto 1rem"><img src="/assets/images/claude-buddy/puppy-clock.jpg" alt="Orange M5StickC with a yellow ASCII puppy, pink hearts, the name Buddy, and a clock that reads 14:32." width="160" height="200"></figure>
</div>

### What did I do?

- Ported the firmware to the `M5StickC` library and handled the missing buzzer.
- Fixed how the pets are drawn. Their lines were too long for the smaller screen and wrapped on top of each other, which left the pets unreadable.
- Redesigned the stats, info and settings screens for lines of about 12 characters.
- Drew a new puppy by hand, with 44 poses over seven moods, and redrew the cat and the penguin.
- Fixed the status shown after Claude disconnects, set up a build in CI and wrote the installation guide.

### Results

- The buddy runs on the classic M5StickC, on a screen with about 40% of the pixels of the Plus.
- All 18 original pets fit on the smaller screen, and the puppy makes 19.
- Approving or denying Claude's requests from the device works as in the original.
- The code is open source, under the MIT License.
