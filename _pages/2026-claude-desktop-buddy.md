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
description: "A cute ASCII pet that shows what Claude is doing, ported to the smaller screen of the classic M5StickC."
---

[Claude Desktop Buddy](https://github.com/anthropics/claude-desktop-buddy) is an open-source firmware from Anthropic that turns a small device into a companion for Claude, with an ASCII pet that reacts to what Claude is doing.

Originally, this project was released for the [M5StickC Plus](https://docs.m5stack.com/en/core/m5stickc_plus), but since I had a couple of old [classic M5StickC](https://docs.m5stack.com/en/core/m5stickc) catching dust in a drawer, I decided to port the firmware. This endeavour ended up being much more work than I could have anticipated, because the small screen changes everything.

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

- Ported the firmware to the `M5StickC` library and handled the smaller screen and missing buzzer.
- Fixed how the pets are drawn. Their lines were too long for the smaller screen and wrapped on top of each other, which left the pets unreadable.
- Redesigned the stats, info and settings screens for lines of about 12 characters.
- Drew a new puppy by hand, with 44 poses over seven moods, and redrew the cat and the penguin.
- Fixed the status shown after Claude disconnects, set up a build in CI and wrote the installation guide.

### Results

<figure><img src="/assets/images/claude-buddy/device.jpg" alt="Orange M5StickC standing on a table. Its screen shows a sleeping ASCII pet with its mood, fed and energy levels." width="1084" height="929" style="max-width: min(100%, 22rem)"><figcaption>The port on the classic M5StickC, with the pet asleep because Claude is not connected.</figcaption></figure>

- The buddy runs on the classic M5StickC, on a screen with about 40% of the pixels of the Plus.
- All 18 original pets fit on the smaller screen, and the puppy makes 19.
- Approving or denying Claude's requests from the device works as in the original.
- The code is open source, under the MIT License.
