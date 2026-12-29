---
title: "Porting Claude Desktop Buddy to the classic M5StickC, with new pets"
tags:
    - Hardware
    - Firmware
permalink: /blog/claude-buddy-m5stick/
description: "How I ported Claude Desktop Buddy to the classic M5StickC: a smaller screen, shredded ASCII pets, a new puppy, and a cat that needed more cat."
---

How I made Claude Desktop Buddy fit on the classic M5StickC device: a smaller screen, but improved and extra ASCII pets!

---

[Claude Desktop Buddy](https://github.com/anthropics/claude-desktop-buddy) is an open-source project from Anthropic, by Felix Rieseberg, that puts a small pet on a device you can keep on your desk. The pet is drawn with plain text characters, what we call ASCII art, and the device connects to Claude by Bluetooth.

The pet reacts to what Claude is doing. It sleeps when nothing is happening and wakes up when you start working. When Claude needs permission to run something, the pet gets impatient, and you can approve or deny the request right from the device.

The project was made for the [M5StickC Plus](https://docs.m5stack.com/en/core/m5stickc_plus), a tiny computer with a screen, two buttons and a battery. I had a [classic M5StickC](https://docs.m5stack.com/en/core/m5stickc) collecting dust in one of my drawers. It also has a screen, two buttons and a battery, and that made me wonder: could the buddy run there too?<sidenote role="note" style="--note-top: 50%">The classic M5StickC is older and has a smaller screen than the Plus.</sidenote>

<figure><img src="/assets/images/claude-buddy/device.jpg" alt="Orange M5StickC on a table, with a sleeping ASCII pet and its mood, fed and energy levels on the screen." width="1084" height="929"><figcaption>The classic M5StickC running the port, with the pet asleep because Claude is not connected.</figcaption></figure>

## Almost the same device

Can a buddy made for the M5StickC Plus run on the classic M5StickC? I started by checking the differences between the two devices. Lucky for me, they share most of their chips, which means that most of the original code can stay as it is, and to make the buddy work I'd need a port, not a rewrite. This is how they compare:

<table style="width: fit-content; max-width: 100%; margin-inline: auto">
<thead>
<tr><td></td><th scope="col" style="text-align: center">Classic M5StickC</th><th scope="col" style="text-align: center">M5StickC Plus</th></tr>
</thead>
<tbody>
<tr><td style="text-align: center">Display</td><td style="text-align: center">0.96" LCD (80&nbsp;×&nbsp;160)</td><td style="text-align: center">1.14" LCD (135&nbsp;×&nbsp;240)</td></tr>
<tr><td style="text-align: center">Audio</td><td style="text-align: center">Microphone</td><td style="text-align: center">Microphone and buzzer</td></tr>
<tr><td style="text-align: center">Battery</td><td style="text-align: center">80 or 95 mAh</td><td style="text-align: center">120 mAh</td></tr>
<tr><td style="text-align: center">Processor</td><td style="text-align: center">ESP32-PICO-D4</td><td style="text-align: center">ESP32-PICO-D4</td></tr>
<tr><td style="text-align: center">Flash</td><td style="text-align: center">4 MB</td><td style="text-align: center">4 MB</td></tr>
</tbody>
</table>

For the port, two of these differences matter: the display and the buzzer. Since each device also comes with its own library, I started there.<sidenote role="note" style="--note-top: -250%">The battery of the classic had 80 mAh at first, and 95 mAh from March 2020.</sidenote>

### The library

The library is the layer between the firmware and the hardware. Both versions expose a global `M5` object with almost the same interface, and most calls work as they are once the header changes from `M5StickCPlus.h` to `M5StickC.h`. One exception is the real-time clock. The newer library reads and writes the date with `GetDate` and `SetDate`, but in the older one the same methods are called `GetData` and `SetData`. It looks like a typo, but those are the real names.

### The buzzer

The other exception is the buzzer, because the older library has no `M5.Beep`. In the firmware, every sound goes through a single `beep()` function. I turned it into a no-op, and the code that calls it didn't have to change.

## A smaller screen

The screen was the real work. It has about 40% of the pixels of the Plus, and everything in the original code was placed with the larger screen in mind.

### Where did my pet go?

The first thing that broke was the pet itself. The original code draws each pet at double size, around the center of a screen that is 135 pixels wide. My screen is only 80 pixels wide, and the lines of the drawing don't fit. When a line is too long, the rest of it continues on the next row, on top of the line that was already there. As a result, the pet becomes a pile of slashes and brackets.

To fix it, I draw the pets at normal size and around the center of the smaller screen. There was one more detail. Each line of a pet has empty spaces around it, and those spaces count when the line is centered. Once I trimmed them, every pet was back in one piece.

You can compare both versions below by switching between "Before" and "After the fix". The buttons of the stick also work. Press A to approve what Claude is asking, or B to deny it. If you approve in under 5 seconds, you get hearts!

{% buddy_lab data="claude-buddy" %}The pets come from the firmware, <em>Before</em> simulates the original drawing code, and the text on the screen is simplified.{% endbuddy_lab %}

### Twelve characters per line

With the pet in place, I could look at the rest of the screens, and everything else was still too wide. At the smallest font, a line fits about 12 characters. That is not a lot of space to say something useful, and I had to rethink the screens one by one.<sidenote role="note" style="--note-top: 55%"><img style="display: block; margin-bottom: 0.5rem" src="/assets/images/claude-buddy/twelve-characters.svg" alt="The 80-pixel screen of the stick, filled by the 12 characters of Claude Buddy, 6 pixels wide each." width="160" height="84">Each character is 6 pixels wide. With a small margin, 12 of them fit in 80 pixels.</sidenote>

Some screens needed a new layout. The stats of the pet went from two long pages to three short ones. In the settings, the names were colliding with their values. Now the value of the selected setting goes on its own line with a color: green for on, grey for off, and orange for the rest. Other screens only needed fewer words. For example, a message like "called Bash" became `> Bash`. Long names now drop to the small font instead of being cut. "Mia's" still fits in the big one!

### The case of the chopped name

My favorite bug was in the clock. While the stick was charging, the name of the pet appeared chopped, and the reason was not obvious. It turned out that two parts of the code were drawing the same screen. One of them stopped at pixel 82, and the other started at pixel 90. Nobody was cleaning the 8 pixels in between, and the name was crossing them.

<figure class="photo-portrait"><img src="/assets/images/claude-buddy/puppy-clock.jpg" alt="Orange M5StickC with a yellow ASCII puppy, pink hearts, the name Buddy, and a clock that reads 14:32." width="360" height="610"><figcaption>The clock after the fix, with a happy puppy and its full name.</figcaption></figure>

## New and improved pets

At this point the port was working, but there was something missing. The original comes with 18 pets, and none of them was a dog. That had to change! The puppy is now number 6 on the list:

```text
 /)---(\
(/ . . \)
 \ (*) /
```

Drawing the puppy was surprisingly hard work, because I had to do it by hand. It has 44 poses, spread over seven moods. You would expect an LLM to help with this, but LLMs are pretty bad at ASCII art. They are trained to predict text one token after another, and a drawing only makes sense in two dimensions. An ear has to sit right above an eye, but the model reads the drawing as one long sequence, where those two characters aren't neighbours. On top of that, a token can group several spaces or symbols together, which makes it hard to keep the columns aligned. One extra space, and the puppy loses its face.<sidenote role="note" style="--note-top: 17%">The moods are sleep, idle, busy, attention, celebrate, dizzy and heart.</sidenote>

### More cat

Then I got [an issue](https://github.com/ojeda-e/claude-desktop-buddy-classic/issues/13) saying that the cat was not quite cat enough. Fair enough! The original cat used only four of the five lines available, and it had no whiskers. I redrew it with a bigger head that fills the five lines, and a `==` on each side for the whiskers.

This is the cat before and after:

```text
   Before          After

   /\_/\         /\___/\
 ( o   o )      /       \
  (  w   )     == o   o ==
  (")_(")       \   w   /
                 \_____/
```

### The penguin

Once the cat was fixed, the penguin was next, because it looked more like an egg with feet:

```text
   Before          After

   .---.           .---.
  ( o>o )         /u v u\
 /(     )\       /| ___ |\
  `-----`         \(___)/
   J   L           ^^ ^^
```

With five lines of text, you only have a few characters to show the whole personality of an animal.

## Try it

If you have a classic M5StickC in a drawer, this is a good excuse to take it out. You need a USB-C cable and [PlatformIO](https://platformio.org/), the tool that builds the code and sends it to the stick:

```bash
git clone \
  https://github.com/ojeda-e/claude-desktop-buddy-classic.git
cd claude-desktop-buddy-classic
pio run
pio run -t upload
```

When it finishes, the pet appears asleep. This is expected, because it isn't connected to Claude yet. In Claude Desktop, turn on Developer Mode from Help → Troubleshooting. Then open Developer → Open Hardware Buddy… and connect your stick.

<figure class="photo-pair"><img src="/assets/images/claude-buddy/developer-menu.jpg" alt="Developer menu of Claude Desktop with Open Hardware Buddy selected." width="1000" height="701"><img src="/assets/images/claude-buddy/hardware-buddy-window.jpg" alt="Hardware Buddy window with a Connect button and the message No buddy paired." width="1000" height="700"><figcaption>The menu option, and the window where you connect the stick.</figcaption></figure>

If your stick is not on the list, check that its screen is on. With the screen off, it doesn't show up over Bluetooth.

The [README](https://github.com/ojeda-e/claude-desktop-buddy-classic#readme) has all the steps in more detail.

My old M5StickC is no longer collecting dust. It now sits on my desk, with a puppy that gets impatient every time Claude needs my permission. If your pet needs to be more of something, open an issue!
