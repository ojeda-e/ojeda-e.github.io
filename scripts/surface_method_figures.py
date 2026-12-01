import base64
import math
import struct
import zlib
from pathlib import Path

import numpy as np

BINS = 5
CELL = 44
SIDE = BINS * CELL
TOP = 44
PANELS = (40, 370, 650)
WIDTH, HEIGHT = 876, 320
PIXELS = 110
TILE, TILE_GAP = 64, 14
FOURIER_MODES = ((0, 1), (1, -1), (1, 0), (1, 1))
FRAMES = 11
FRAME_TILE, FRAME_GAP, FRAME_ELLIPSIS = 62, 6, 34
FRAME_COLUMNS = (8, 376, 744)
FRAME_STRIP = 4 * FRAME_TILE + 2 * FRAME_GAP + FRAME_ELLIPSIS
RESULT_TILE = 104
GAP_BINS = 5
GAP_SIDE = GAP_BINS * CELL
GAP_ARROW = 70
GAP_LEFT, GAP_TOP = 46, 38
GAP_TOPS = tuple(GAP_TOP + row * (GAP_SIDE + GAP_ARROW) for row in range(3))
GAP_TEXT = 296
GAP_WIDTH, GAP_HEIGHT = 648, GAP_TOPS[-1] + GAP_SIDE + 1
EMPTY_BIN = (2, 2)
UNDEFINED = "#9a9a9a"
DEFINED = "#dfe8e2"
INDEX_COLOURS = {"i": "#1f5fa8", "j": "#a8480f"}
GAP_STYLE = f"""
text {{ font-size: 19px; }}
.i {{ fill: {INDEX_COLOURS["i"]}; }}
.j {{ fill: {INDEX_COLOURS["j"]}; }}
@media (prefers-color-scheme: dark) {{
.i {{ fill: #8ab8f0; }}
.j {{ fill: #f0a870; }}
}}
"""
INK = "#222629"
YLGNBU_REVERSED = "081d58 253494 225ea8 1d91c0 41b6c4 7fcdbb c7e9b4 edf8b1 ffffd9".split()
BWR = "0000ff ffffff ff0000".split()
OUTPUT = Path(__file__).parents[1] / "assets/images/membrane-curvature-2"
STYLE = """
text { fill: #222629; font: 23px Newsreader, Georgia, serif; text-anchor: middle; }
.code { font: 19px ui-monospace, Menlo, monospace; }
.line { fill: none; stroke: #5a645f; stroke-width: 1.5; }
.head { fill: #5a645f; }
@media (prefers-color-scheme: dark) {
text { fill: #f2efe9; }
.line { stroke: #9aa5a0; }
.head { fill: #9aa5a0; }
}
"""
ATOMS = (
    (0.36, 0.3, 0.07),
    (0.48, 1.39, 0.18),
    (0.39, 2.4, 0.22),
    (0.46, 3.2, 0.13),
    (0.48, 4.33, 0.07),
    (1.25, 0.25, 0.11),
    (1.7, 0.45, 0.28),
    (1.34, 1.47, 0.37),
    (1.75, 2.3, 0.61),
    (1.71, 3.33, 0.52),
    (1.26, 3.6, 0.28),
    (1.67, 4.27, 0.3),
    (2.71, 0.39, 0.27),
    (2.26, 0.22, 0.2),
    (2.79, 1.8, 0.78),
    (2.54, 3.24, 0.7),
    (2.74, 3.8, 0.5),
    (2.44, 4.21, 0.35),
    (3.2, 2.48, 0.81),
    (3.42, 3.64, 0.56),
    (3.38, 3.2, 0.71),
    (3.35, 4.34, 0.32),
    (4.28, 0.48, 0.25),
    (4.43, 1.73, 0.41),
    (4.44, 2.74, 0.48),
    (4.29, 3.67, 0.34),
    (4.33, 4.19, 0.27),
)
GRID = [(column, row) for column in range(BINS) for row in range(BINS)]


def channels(height, stops=YLGNBU_REVERSED):
    position = min(max(height, 0), 1) * (len(stops) - 1)
    index = min(int(position), len(stops) - 2)
    low, high = (bytes.fromhex(stop) for stop in stops[index : index + 2])
    return bytes(round(a + (position - index) * (b - a)) for a, b in zip(low, high))


def colour(height):
    return UNDEFINED if height is None else "#" + channels(height).hex()


def average_height(point):
    heights = [z for x, y, z in ATOMS if (int(x), int(y)) == point]
    return sum(heights) / len(heights) if heights else None


def periodic_distance(a, b):
    return math.hypot(*(min(abs(p - q), BINS - abs(p - q)) for p, q in zip(a, b)))


def nearest_atom(point):
    return min(ATOMS, key=lambda atom: periodic_distance(point, atom[:2]))


def fourier_functions(x, y):
    phases = [2 * np.pi * (m * x + n * y) / BINS for m, n in FOURIER_MODES]
    waves = [wave(phase) for phase in phases for wave in (np.cos, np.sin)]
    return np.stack([np.ones_like(x), *waves], axis=-1)


def pixel_functions():
    centres = (np.arange(PIXELS) + 0.5) * BINS / PIXELS
    return fourier_functions(*np.meshgrid(centres, centres[::-1]))


def fitted_coefficients():
    x, y, z = np.array(ATOMS).T
    return np.linalg.lstsq(fourier_functions(x, y), z, rcond=None)[0]


def to_canvas(left, x, y):
    return round(left + x * CELL, 1), round(TOP + SIDE - y * CELL, 1)


def text(x, y, content, attributes=""):
    return f'<text x="{x}" y="{y}" {attributes}>{content}</text>'


def title(left, content):
    return text(left + SIDE / 2, 26, content)


def box(left):
    return f'<rect class="line" x="{left}" y="{TOP}" width="{SIDE}" height="{SIDE}"/>'


def grid_lines(left):
    path = "".join(
        f"M{left + k * CELL} {TOP}v{SIDE}M{left} {TOP + k * CELL}h{SIDE}" for k in range(BINS + 1)
    )
    return f'<path class="line" d="{path}"/>'


def height_map(left, height_of):
    cells = []
    for point in GRID:
        x, y = to_canvas(left, point[0], point[1] + 1)
        cells.append(
            f'<rect x="{x}" y="{y}" width="{CELL}" height="{CELL}" '
            f'fill="{colour(height_of(point))}" stroke="{INK}"/>'
        )
    return "".join(cells)


def png(heights, stops):
    rows = b"".join(b"\0" + b"".join(channels(value, stops) for value in row) for row in heights)
    size = struct.pack(">IIBBBBB", *heights.shape[::-1], 8, 2, 0, 0, 0)
    chunks = ((b"IHDR", size), (b"IDAT", zlib.compress(rows, 9)), (b"IEND", b""))
    return b"\x89PNG\r\n\x1a\n" + b"".join(
        struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
        for kind, data in chunks
    )


def smooth_map(left, top, side, heights, stops=YLGNBU_REVERSED):
    data = base64.b64encode(png(heights, stops)).decode()
    frame = f'x="{left}" y="{top}" width="{side}" height="{side}"'
    return f'<image {frame} href="data:image/png;base64,{data}"/><rect class="line" {frame}/>'


def mode_tiles(left):
    functions = np.moveaxis(pixel_functions(), -1, 0)
    step = TILE + TILE_GAP
    return "".join(
        smooth_map(left + index % 3 * step, TOP + index // 3 * step, TILE, (values + 1) / 2)
        for index, values in enumerate(functions)
    )


def colorbar(left):
    last = len(YLGNBU_REVERSED) - 1
    stops = "".join(
        f'<stop offset="{index / last}" stop-color="#{stop}"/>' for index, stop in enumerate(YLGNBU_REVERSED)
    )
    top = TOP + SIDE + 12
    return (
        f'<linearGradient id="heights">{stops}</linearGradient>'
        f'<rect class="line" x="{left}" y="{top}" width="{SIDE}" height="12" style="fill:url(#heights)"/>'
        + text(left, top + 34, "low", 'style="text-anchor:start"')
        + text(left + SIDE, top + 34, "high", 'style="text-anchor:end"')
    )


def atoms(left):
    dots = []
    for x, y, z in ATOMS:
        cx, cy = to_canvas(left, x, y)
        dots.append(f'<circle cx="{cx}" cy="{cy}" r="8" fill="{colour(z)}" stroke="#8d9893" stroke-width="1.5"/>')
    return "".join(dots)


def grid_points(left):
    centres = (to_canvas(left, *point) for point in GRID)
    return "".join(f'<circle class="head" cx="{x}" cy="{y}" r="4"/>' for x, y in centres)


def links(left):
    path = ""
    for point in GRID:
        (x1, y1), (x2, y2) = to_canvas(left, *point), to_canvas(left, *nearest_atom(point)[:2])
        path += f"M{x1} {y1}L{x2} {y2}"
    return f'<path class="line" style="stroke-width:2.5" d="{path}"/>'


def next_step(x, y=TOP + SIDE / 2):
    return (
        f'<path class="line" style="stroke-width:2.5" d="M{x} {y}h26"/>'
        f'<path class="head" d="M{x + 36} {y}l-12 -7v14z"/>'
    )


def span(x, y, rotation, size=SIDE):
    half = size / 2
    return (
        f'<g transform="translate({x} {y}) rotate({rotation})">'
        f'<path class="line" d="M{8 - half} 0H{half - 8}"/>'
        f'<path class="head" d="M{-half} 0l10 -5v10zM{half} 0l-10 -5v10z"/></g>'
    )


def dimensions(left, across, upwards, attributes=""):
    middle, centre, bottom = left + SIDE / 2, TOP + SIDE / 2, TOP + SIDE
    return (
        span(middle, bottom + 14, 0)
        + span(left - 14, centre, 90)
        + text(middle, bottom + 39, across, attributes)
        + text(0, 0, upwards, f'{attributes} transform="translate({left - 25} {centre}) rotate(-90)"')
    )


def length(axis):
    return f'<tspan font-style="italic">L</tspan><tspan font-size="16" dy="5">{axis}</tspan>'


def save(name, shapes, width=WIDTH, height=HEIGHT, style=STYLE):
    body = "\n".join(shapes)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    (OUTPUT / name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}">\n<style>{style}</style>\n{body}\n</svg>\n'
    )


def binning_figure():
    first, second, third = PANELS
    return [
        title(first, "Atoms of reference"),
        box(first),
        atoms(first),
        dimensions(first, length("x"), length("y")),
        next_step(276),
        title(second, "Grid of bins"),
        grid_lines(second),
        atoms(second),
        dimensions(second, "n_x_bins", "n_y_bins", 'class="code"'),
        next_step(602),
        title(third, "Average height"),
        height_map(third, average_height),
        colorbar(third),
    ]


def binning_nearest_figure():
    first, second, third = PANELS
    return [
        title(first, "Grid points"),
        grid_lines(first),
        atoms(first),
        grid_points(first),
        next_step(297),
        title(second, "Nearest lipid"),
        grid_lines(second),
        links(second),
        atoms(second),
        grid_points(second),
        next_step(602),
        title(third, "Height of nearest lipid"),
        height_map(third, lambda point: nearest_atom(point)[2]),
        colorbar(third),
    ]


def fourier_figure():
    first, second, third = PANELS
    return [
        title(first, "Atoms of reference"),
        box(first),
        atoms(first),
        next_step(297),
        title(second, "Fourier modes"),
        mode_tiles(second),
        next_step(602),
        title(third, "Fitted surface"),
        smooth_map(third, TOP, SIDE, pixel_functions() @ fitted_coefficients()),
        colorbar(third),
    ]


def undefined_terms():
    surface = np.zeros((GAP_BINS, GAP_BINS))
    surface[EMPTY_BIN] = np.nan
    y, x = np.gradient(surface)
    yy, _ = np.gradient(y)
    xy, xx = np.gradient(x)
    height = {"": np.isnan(surface)}
    first = {"x": np.isnan(x), "y": np.isnan(y)}
    second = {"xx": np.isnan(xx), "yy": np.isnan(yy), "xy": np.isnan(xy)}
    return height, {**height, **first}, {**first, **second}


def bin_corner(top, row, column):
    return GAP_LEFT + column * CELL, top + row * CELL


def undefined_map(top, terms):
    undefined = np.any(list(terms.values()), axis=0)
    cells = []
    for position, is_undefined in np.ndenumerate(undefined):
        x, y = bin_corner(top, *position)
        cells.append(
            f'<rect x="{x}" y="{y}" width="{CELL}" height="{CELL}" '
            f'fill="{UNDEFINED if is_undefined else DEFINED}" stroke="{INK}"/>'
        )
    return "".join(cells)


def term_labels(top, terms):
    labels = []
    for position in np.ndindex(GAP_BINS, GAP_BINS):
        x, y = bin_corner(top, *position)
        names = [name for name, undefined in terms.items() if undefined[position]]
        for index, name in enumerate(names):
            baseline = y + CELL / 2 + 4 + (index - (len(names) - 1) / 2) * 17
            label = f'z<tspan font-size="13" dy="4">{name}</tspan>'
            labels.append(text(x + CELL / 2, baseline, label, f'style="fill:{INK};font-size:18px;font-style:italic"'))
    return "".join(labels)


def arrows_to_neighbours(top):
    x, y = bin_corner(top, *EMPTY_BIN)
    return "".join(
        f'<path fill="{INK}" stroke="{INK}" stroke-width="2" transform="translate({x + CELL / 2} {y + CELL / 2}) rotate({angle})" '
        'd="M5 0H14M21 0l-8 -4v8z"/>'
        for angle in (0, 90, 180, 270)
    )


def neighbour_labels(top):
    x, y = bin_corner(top, *EMPTY_BIN)
    labels = []
    for index, offset, column, row in (("i", "+1", 1, 0), ("i", "−1", -1, 0), ("j", "+1", 0, -1), ("j", "−1", 0, 1)):
        label = f'<tspan font-style="italic">{index}</tspan>{offset}'
        style = f'style="fill:{INDEX_COLOURS[index]};font-size:18px"'
        labels.append(text(x + (column + 0.5) * CELL, y + (row + 0.5) * CELL + 6, label, style))
    return "".join(labels)


def derivative(name):
    subscript = f'<tspan font-size="13" font-style="italic" dy="4">{name}</tspan><tspan dy="-4">&#8203;</tspan>'
    return f'<tspan font-style="italic">z</tspan>{subscript if name else ""}'


def index_label(index, offset=""):
    return f'<tspan class="{index}"><tspan font-style="italic">{index}</tspan>{offset}</tspan>'


def derivative_at(name, i_offset="", j_offset=""):
    return f"{derivative(name)}({index_label('i', i_offset)}, {index_label('j', j_offset)})"


def bin_positions(top):
    labels = []
    for step, offset in enumerate(("−2", "−1", "", "+1", "+2")):
        centre = (step + 0.5) * CELL
        labels.append(text(GAP_LEFT + centre, top - 8, index_label("i", offset)))
        labels.append(text(GAP_LEFT - 22, top + GAP_SIDE - centre + 6, index_label("j", offset)))
    return "".join(labels)


def finite_difference(baseline, widths, result, defined, undefined, axis):
    result_width, defined_width, undefined_width = widths
    start = GAP_TEXT + result_width + 6
    end = start + defined_width + 26 + undefined_width
    middle, last = (start + end) / 2, end - undefined_width / 2
    return "".join(
        [
            text(last, baseline - 40, "undefined"),
            f'<path class="line" style="stroke-width:2" d="M{last} {baseline - 35}v8"/>',
            f'<path class="head" d="M{last} {baseline - 19}l-5 -9h10z"/>',
            f'<rect class="line" x="{end - undefined_width - 1}" y="{baseline - 18:.1f}" '
            f'width="{undefined_width}" height="26" rx="5"/>',
            text(start + defined_width / 2, baseline, defined),
            text(start + defined_width + 12, baseline, "−"),
            text(last, baseline, undefined),
            f'<path class="line" d="M{start} {baseline + 14}H{end}"/>',
            text(middle, baseline + 36, f'2Δ<tspan font-style="italic">{axis}</tspan>'),
            text_line(baseline + 20, f"{result} ≈"),
        ]
    )


def text_line(y, content):
    return text(GAP_TEXT, y, content, 'style="text-anchor:start"')


def undefined_legend():
    return (
        f'<rect x="{GAP_WIDTH - 157}" y="{GAP_TOP - 35}" width="18" height="18" fill="{UNDEFINED}" stroke="{INK}"/>'
        + text(GAP_WIDTH - 1, GAP_TOP - 20, "Undefined bins", 'style="text-anchor:end"')
    )


def italic(symbol, attributes=""):
    return f'<tspan font-style="italic" {attributes}>{symbol}</tspan>'


def next_row(top):
    return f'<g transform="translate({GAP_LEFT + GAP_SIDE / 2} {top - GAP_ARROW + 5}) rotate(90)">{next_step(0, 0)}</g>'


def bin_size(top):
    return (
        span(GAP_LEFT + CELL / 2, top - 10, 0, CELL)
        + text(GAP_LEFT + CELL / 2, top - 20, f"Δ{italic('x')}")
        + span(GAP_LEFT - 10, top + CELL / 2, 90, CELL)
        + text(GAP_LEFT - 30, top + CELL / 2 + 6, f"Δ{italic('y')}")
    )


def gap_growth_figure():
    surface, first, second = undefined_terms()
    surface_top, first_top, second_top = GAP_TOPS
    axes = " and ".join(
        f"""{italic(index, f'class="{index}"')} {"goes " if index == "i" else ""}along {italic(axis)}"""
        for index, axis in (("i", "x"), ("j", "y"))
    )
    return [
        *(undefined_map(top, terms) for top, terms in zip(GAP_TOPS, (surface, first, second))),
        *(next_row(top) for top in GAP_TOPS[1:]),
        bin_size(surface_top),
        arrows_to_neighbours(GAP_TOPS[0]),
        neighbour_labels(GAP_TOPS[0]),
        bin_positions(first_top),
        bin_positions(second_top),
        term_labels(GAP_TOPS[1], first),
        term_labels(GAP_TOPS[2], second),
        undefined_legend(),
        text_line(surface_top + 14, "Surface:"),
        text_line(surface_top + 43, derivative_at("")),
        text_line(surface_top + 72, f"{axes}."),
        text_line(first_top + 14, "First derivatives:"),
        text_line(first_top + 43, f'{derivative_at("x", "±1")}, {derivative_at("y", "", "±1")}'),
        finite_difference(
            first_top + 150, (108, 76, 60), derivative_at("x", "+1"), derivative_at("", "+2"), derivative_at(""), "x"
        ),
        text_line(second_top + 14, "Second derivatives:"),
        text_line(second_top + 43, f'{derivative_at("xx")}, {derivative_at("xx", "±2")},'),
        text_line(
            second_top + 72,
            f'{derivative_at("yy")}, {derivative_at("yy", "", "±2")}, {derivative_at("xy", "±1", "±1")}',
        ),
        finite_difference(
            second_top + 166,
            (125, 106, 87),
            derivative_at("xy", "+1", "+1"),
            derivative_at("x", "+1", "+2"),
            derivative_at("x", "+1"),
            "y",
        ),
    ]


def mean_curvature(surface):
    step = BINS / PIXELS
    slope_y, slope_x = np.gradient(surface, step)
    bend_xy, bend_xx = np.gradient(slope_x, step)
    bend_yy = np.gradient(slope_y, step, axis=0)
    numerator = (1 + slope_x**2) * bend_yy + (1 + slope_y**2) * bend_xx - 2 * slope_x * slope_y * bend_xy
    return numerator / (2 * (1 + slope_x**2 + slope_y**2) ** 1.5)


def fluctuating_surfaces():
    coefficients = fitted_coefficients()
    fluctuations = np.random.default_rng(7).normal(0, 0.07, (FRAMES, len(coefficients)))
    fluctuations[:, 0] = 0
    return [pixel_functions() @ (coefficients + change) for change in fluctuations]


def frame_strip(left, top, symbol, maps, draw):
    step = FRAME_TILE + FRAME_GAP
    positions = [left, left + step, left + 2 * step, left + FRAME_STRIP - FRAME_TILE]
    shapes = [text(left + 3 * step + (FRAME_ELLIPSIS - FRAME_GAP) / 2, top + FRAME_TILE / 2 + 5, "…")]
    for x, values, index in zip(positions, [*maps[:3], maps[-1]], "123n"):
        label = f'<tspan font-style="italic">{symbol}</tspan><tspan font-size="14" dy="4">{index}</tspan>'
        shapes += [draw(x, top, FRAME_TILE, values[::2, ::2]), text(x + FRAME_TILE / 2, top - 10, label)]
    return "".join(shapes)


def frame_row(top, option, titles, columns):
    centres = [FRAME_COLUMNS[0] + FRAME_STRIP / 2, FRAME_COLUMNS[1] + FRAME_STRIP / 2, FRAME_COLUMNS[2] + RESULT_TILE / 2]
    middle = top + 100 + FRAME_TILE / 2
    return [
        text(FRAME_COLUMNS[0], top, option, 'class="code" style="text-anchor:start;font-weight:600"'),
        *(text(centre, top + 46, label) for centre, label in zip(centres, titles)),
        *columns,
        next_step(FRAME_COLUMNS[1] - 48, middle),
        next_step(FRAME_COLUMNS[2] - 48, middle),
    ]


def curvature_order_figure():
    surfaces = fluctuating_surfaces()
    curvatures = [mean_curvature(surface) for surface in surfaces]
    average_surface = np.mean(surfaces, axis=0)
    limit = np.abs(curvatures).max()

    def surface_map(left, top, side, values):
        return smooth_map(left, top, side, values)

    def curvature_map(left, top, side, values):
        return smooth_map(left, top, side, (values / limit + 1) / 2, BWR)

    def result(top, values):
        return curvature_map(FRAME_COLUMNS[2], top + 100 - (RESULT_TILE - FRAME_TILE) / 2, RESULT_TILE, values)

    first, second = 20, 250
    middle_tile = FRAME_COLUMNS[1] + (FRAME_STRIP - RESULT_TILE) / 2
    return [
        *frame_row(
            first,
            "curvature_on='per_frame'",
            ("Surfaces", "Curvature of each surface", "Average"),
            [
                frame_strip(FRAME_COLUMNS[0], first + 100, "S", surfaces, surface_map),
                frame_strip(FRAME_COLUMNS[1], first + 100, "H", curvatures, curvature_map),
                result(first, np.mean(curvatures, axis=0)),
            ],
        ),
        *frame_row(
            second,
            "curvature_on='average_surface'",
            ("Surfaces", "Average surface", "Curvature"),
            [
                frame_strip(FRAME_COLUMNS[0], second + 100, "S", surfaces, surface_map),
                surface_map(middle_tile, second + 100 - (RESULT_TILE - FRAME_TILE) / 2, RESULT_TILE, average_surface),
                result(second, mean_curvature(average_surface)),
            ],
        ),
    ]


if __name__ == "__main__":
    save("binning.svg", binning_figure())
    save("binning-nearest.svg", binning_nearest_figure())
    save("fourier.svg", fourier_figure())
    save("gap-growth.svg", gap_growth_figure(), width=GAP_WIDTH, height=GAP_HEIGHT, style=STYLE + GAP_STYLE)
    save("curvature-order.svg", curvature_order_figure(), height=450)
