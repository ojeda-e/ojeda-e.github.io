import json
from pathlib import Path

import MDAnalysis as mda
import numpy as np
from membrane_curvature.base import MembraneCurvature
from membrane_curvature.tests.datafiles import GRO_MEMBRANE_PROTEIN, MEMB_GRO, XTC_MEMBRANE_PROTEIN

OUTPUT = Path(__file__).parent.parent / "assets" / "data"
UPPER_LEAFLET = "resid 1902-2355 and name PO4"
METHODS = ("binning", "binning_nearest", "fourier")
GRID_BINS = (10, 15, 20, 25)
SNAPSHOT_BEADS = {
    "reference": "resid 103-1023 and name PO4",
    "headgroups": "resid 1126-2046 and name PO4",
    "lipids": "resname POPC POPE and not name PO4",
    "cholesterolHeads": "resname CHOL and name ROH",
    "cholesterol": "resname CHOL and not name ROH",
}
SNAPSHOT_SURFACE_BINS = 12
SNAPSHOT_UNIT = 0.5


def mean_curvature(method, bins):
    universe = mda.Universe(str(GRO_MEMBRANE_PROTEIN), str(XTC_MEMBRANE_PROTEIN))
    analysis = MembraneCurvature(
        universe, select=UPPER_LEAFLET, surface_method=method, n_x_bins=bins, n_y_bins=bins
    ).run()
    return analysis.results.average_mean


def as_rows(curvature):
    return [[None if np.isnan(value) else round(float(value), 5) for value in row] for row in curvature]


def write_json(name, content):
    (OUTPUT / name).write_text(json.dumps(content) + "\n")


def write_curvature_maps():
    curvatures = {(method, bins): mean_curvature(method, bins) for method in METHODS for bins in GRID_BINS}
    write_json("abca1-maps.json", {
        "limit": 0.02,
        "methods": list(METHODS),
        "grids": {bins: {method: as_rows(curvatures[method, bins]) for method in METHODS} for bins in GRID_BINS},
    })


def in_snapshot_units(lengths):
    return np.rint(np.asarray(lengths) / SNAPSHOT_UNIT).astype(int).ravel().tolist()


def write_membrane_snapshot():
    universe = mda.Universe(str(MEMB_GRO))
    analysis = MembraneCurvature(
        universe,
        select=SNAPSHOT_BEADS["reference"],
        surface_method="binning",
        n_x_bins=SNAPSHOT_SURFACE_BINS,
        n_y_bins=SNAPSHOT_SURFACE_BINS,
    ).run()
    width, depth = universe.dimensions[:2]
    middle = universe.select_atoms("name PO4").center_of_geometry()[2]
    centre = np.array([width / 2, depth / 2, middle])
    write_json("membrane-snapshot.json", {
        "unit": SNAPSHOT_UNIT,
        "box": [float(width), float(depth)],
        "beads": {
            kind: in_snapshot_units(universe.select_atoms(selection).positions - centre)
            for kind, selection in SNAPSHOT_BEADS.items()
        },
        "surface": (analysis.results.average_z_surface - middle).round(2).tolist(),
    })


def main():
    write_curvature_maps()
    write_membrane_snapshot()


if __name__ == "__main__":
    main()
