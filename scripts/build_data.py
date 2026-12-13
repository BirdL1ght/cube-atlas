"""Build the static formula cards, SVG diagrams and data.js.

Card titles, group labels, notes and tips come from `scripts/catalog_meta.json`
(a frozen snapshot of the verified catalogue metadata). Algorithms and their
engine checks come from `scripts/source_data.py`, so formulas remain centralised.
"""
from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).parent))

import source_data as D  # noqa: E402
from cube import (  # noqa: E402
    algorithm_tokens, apply_algorithm, face_arrays, invert_algorithm,
    parse_algorithm, setup_for, solved_state, standard_orientation,
)
from diagrams import isometric_svg, top_svg, two_layer_svg, write_svg  # noqa: E402

ASSETS = ROOT / "assets" / "img"
CATALOG = json.loads((Path(__file__).parent / "catalog_meta.json").read_text(encoding="utf-8"))
VERSION = 7
VQ = f"?v={VERSION}"


def save(img: str, svg: str) -> str:
    """Save one generated SVG using the catalogue's stable filename."""
    name = img.split("?", 1)[0]
    path = ROOT / name
    write_svg(path, svg)
    return f"{name}{VQ}"


def check_count(section: str, cases: list[dict], expected: int):
    if len(cases) != expected:
        raise SystemExit(f"{section}: expected {expected} cases, got {len(cases)}")


def setup_facelets(state, n: int) -> dict[str, str]:
    """Compact, JSON-safe facelet grids for the exact diagram setup state."""
    grids = face_arrays(state, n)
    return {face: "".join("".join(row) for row in grids[face]) for face in grids}


def animation_setup(alg: str, n: int) -> tuple[dict[str, str], list[int]]:
    """Return the raw inverse state plus the camera rotation used by the diagram."""
    raw = apply_algorithm(solved_state(n), invert_algorithm(alg))
    view = standard_orientation(raw) if n == 3 else (1, 0, 0, 0, 1, 0, 0, 0, 1)
    return setup_facelets(raw, n), list(view)


def beginner_cases() -> list[dict]:
    keys = [
        "corner_insert", "middle_right", "middle_left",
        "cross_dot", "cross_line", "cross_l",
        "sune", "antisune", "corner_perm", "edge_perm",
    ]
    cat = CATALOG["sections"]["beginner"]["cases"]
    check_count("beginner", cat, len(keys))
    out = []
    for index, (meta, key) in enumerate(zip(cat, keys), start=1):
        entry = D.BEGINNER[key]
        alg = entry["alg"]
        if entry.get("setup_alg"):
            state = setup_for(entry["setup_alg"])
            setup = setup_facelets(state, 3)
            view = (1, 0, 0, 0, 1, 0, 0, 0, 1)
        else:
            state = setup_for(alg)
            setup, view = animation_setup(alg, 3)
        svg = isometric_svg(state) if index <= 3 else top_svg(
            state, orient_only=True, cross_only=entry.get("cross_only", False)
        )
        out.append({
            "id": meta["id"],
            "name": meta["name"],
            "alg": alg,
            "moves": len(parse_algorithm(alg)),
            "n": 3,
            "setup": setup,
            "view": view,
            "group": meta["group"],
            "note": meta["note"],
            "tip": meta["tip"],
            "img": save(meta["img"], svg),
        })
    return out


def structured_cases(
    section: str,
    source: list,
    alg_for,
    diagram,
    expected: int,
    n: int = 3,
) -> list[dict]:
    cat = CATALOG["sections"][section]["cases"]
    check_count(section, cat, expected)
    by_code = {}
    for item in source:
        code = item[1] if section == "f2l" else item[1]
        by_code[code] = item
    out = []
    for meta in cat:
        item = by_code.get(meta.get("code"))
        if item is None:
            raise SystemExit(f"{section}: no algorithm for {meta['id']} ({meta.get('code')})")
        alg = alg_for(item)
        setup, view = animation_setup(alg, n)
        out.append({
            **{k: meta[k] for k in ("id", "code", "name", "group") if k in meta},
            "alg": alg,
            "moves": len(parse_algorithm(alg)),
            "n": n,
            "setup": setup,
            "view": view,
            "slot": meta.get("slot"),
            "note": meta.get("note", ""),
            "tip": meta.get("tip", ""),
            "img": save(meta["img"], diagram(meta, alg)),
        })
        if out[-1]["slot"] is None:
            del out[-1]["slot"]
    return out


def main():
    sections = {}
    for key, spec in CATALOG["sections"].items():
        sections[key] = {
            "title": spec["title"],
            "short": spec["short"],
            "desc": spec["desc"],
            "groups": list(spec["groups"]),
        }
        if "groupNames" in spec:
            sections[key]["groupNames"] = spec["groupNames"]

    sections["beginner"]["cases"] = beginner_cases()

    f2l = structured_cases(
        "f2l",
        [(item[0], item[0], item[1], item[2], "") for item in D.F2L],
        lambda item: item[2],
        lambda meta, alg: isometric_svg(setup_for(alg)),
        41,
    )
    sections["f2l"]["cases"] = f2l

    oll = structured_cases(
        "oll",
        [(num, f"OLL {num}", alg, group, "") for num, alg, group, _ in D.OLL],
        lambda item: item[2],
        lambda meta, alg: top_svg(setup_for(alg), orient_only=True),
        57,
    )
    sections["oll"]["cases"] = oll

    pll = structured_cases(
        "pll",
        [(code, f"PLL {code}", alg, group, "") for code, _, alg, group, _ in D.PLL],
        lambda item: item[2],
        lambda meta, alg: top_svg(setup_for(alg), arrows=True),
        21,
    )
    sections["pll"]["cases"] = pll

    layer = structured_cases(
        "c2layer",
        [(cid, f"2×2 OLL · {cid}", alg, group, note) for cid, _, alg, group, note in D.OLL_2]
        + [(cid, f"2×2 PLL · {cid}", alg, "pll", note) for cid, _, alg, note in D.PLL_2],
        lambda item: item[2],
        lambda meta, alg: (
            top_svg(setup_for(alg, n=2), n=2, arrows=True)
            if meta["id"].startswith("C-P-")
            else top_svg(setup_for(alg, n=2), n=2, orient_only=True)
        ),
        9,
        n=2,
    )
    sections["c2layer"]["cases"] = layer

    face = structured_cases(
        "c2face",
        [(cid, f"2×2 OLL · {cid}", alg, group, note) for cid, _, alg, group, note in D.OLL_2]
        + [(cid, f"2×2 PBL · {cid}", alg, cid.split("-", 1)[0], note) for cid, _, alg, note in D.PBL_2],
        lambda item: item[2],
        lambda meta, alg: (
            two_layer_svg(setup_for(alg, n=2))
            if meta["id"].startswith("C-B-")
            else top_svg(setup_for(alg, n=2), n=2, orient_only=True)
        ),
        12,
        n=2,
    )
    sections["c2face"]["cases"] = face

    payload = {
        "meta": {
            "title": CATALOG["meta"]["title"],
            "total": sum(len(s["cases"]) for s in sections.values()),
            "version": 1,
            "built": date.today().isoformat(),
        },
        "sections": sections,
    }
    if payload["meta"]["total"] != 150:
        raise SystemExit(f"expected 150 cards, got {payload['meta']['total']}")

    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    out = ROOT / "assets" / "js" / "data.js"
    out.write_text(
        "/* Generated by scripts/build_data.py — do not edit by hand. */\n"
        f"window.CUBE_DATA = {body};\n",
        encoding="utf-8",
    )
    print(f"built {payload['meta']['total']} cases")
    for key, section in sections.items():
        print(f"  {key:<10} {len(section['cases']):>3} cases")


if __name__ == "__main__":
    main()
