import json
import re
import sys
from pathlib import Path

OUTPUT = Path(__file__).parent.parent / "assets" / "data" / "claude-buddy.json"
PETS = ("puppy", "cat", "penguin")
MOODS = {"asleep": "Sleep", "busy": "Busy", "asking": "Attention", "shaken": "Dizzy", "loved": "Heart"}
FIRST_CHARACTER, LAST_CHARACTER, GLYPH_WIDTH = 32, 126, 5
CREDITS = {
    "pets": "claude-desktop-buddy-classic, MIT License, https://github.com/ojeda-e/claude-desktop-buddy-classic",
    "glyphs": "Adafruit GFX, BSD License, Copyright (c) 2012 Adafruit Industries. All rights reserved. "
    "https://github.com/adafruit/Adafruit-GFX-Library/blob/master/license.txt",
}


def integers(text):
    return [int(number) for number in re.findall(r"-?\d+", text)]


def css_color(rgb565):
    red, green, blue = rgb565 >> 11, (rgb565 >> 5) & 63, rgb565 & 31
    return f"rgb({red * 255 // 31}, {green * 255 // 63}, {blue * 255 // 31})"


def parse_poses(body):
    drawings = {
        name: [json.loads(line) for line in re.findall(r'"(?:[^"\\]|\\.)*"', lines)]
        for name, lines in re.findall(r"const char\* const (\w+)\[5\]\s*=\s*\{(.*?)\};", body)
    }
    order = re.search(r"\* P\[\d+\] = \{(.*?)\}", body)[1]
    return [drawings[name.strip()] for name in order.split(",")]


def parse_shift(body, axis):
    shift = re.search(rf"int8_t {axis}_\w+\[\] = \{{(.*?)\}}", body)
    return integers(shift[1]) if shift else []


def parse_mood(source, function):
    body = re.search(rf"static void do{function}\(.*?\n\}}", source, re.S)[0]
    offset = re.search(r"buddyPrintSprite\(P\[.*?\], 5, (-?\d+)?", body)[1]
    return {
        "poses": parse_poses(body),
        "sequence": integers(re.search(r"SEQ\[\] = \{(.*?)\}", body, re.S)[1]),
        "ticksPerPose": int(re.search(r"beat = \(t / (\d+)\)", body)[1]),
        "top": int(offset or 0),
        "shiftX": parse_shift(body, "X"),
        "shiftY": parse_shift(body, "Y"),
    }


def parse_pet(source):
    return {
        "color": css_color(int(re.search(r"5, .*?(0x[0-9A-F]{4})", source)[1], 16)),
        "moods": {mood: parse_mood(source, function) for mood, function in MOODS.items()},
    }


def parse_glyphs(source):
    table = [int(value, 16) for value in re.findall(r"0x[0-9A-Fa-f]{2}", source)]
    return table[FIRST_CHARACTER * GLYPH_WIDTH : (LAST_CHARACTER + 1) * GLYPH_WIDTH]


def main(firmware, font):
    pets = {pet: parse_pet((Path(firmware) / "src" / "buddies" / f"{pet}.cpp").read_text()) for pet in PETS}
    data = {"credits": CREDITS, "glyphs": parse_glyphs(Path(font).read_text()), "pets": pets}
    OUTPUT.write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
