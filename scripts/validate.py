"""Validate every algorithm in source_data.py against the cube engine."""
from cube import (
    check_f2l,
    check_oll,
    check_pll,
    check_2x2_oll,
    check_2x2_pbl,
)
import source_data as D

failures = []
BEGINNER = D.BEGINNER


def run(label, alg, fn, **kwargs):
    try:
        ok, msg = fn(alg, **kwargs)
    except Exception as exc:  # noqa: BLE001
        ok, msg = False, f"{type(exc).__name__}: {exc}"
    if not ok:
        failures.append((label, alg, msg))
    return ok


print("== 3x3 beginner ==")
run("白角插入", D.BEGINNER["corner_insert"]["alg"], check_f2l, target=None)
run("右槽棱块", D.BEGINNER["middle_right"]["alg"], check_f2l, target=None)
run("左槽棱块", D.BEGINNER["middle_left"]["alg"], check_f2l, target=None)
for key in ("cross_line", "cross_l", "cross_dot", "sune", "antisune"):
    run(D.BEGINNER[key]["name"], D.BEGINNER[key]["alg"], check_oll)
for key in ("corner_perm", "edge_perm"):
    run(D.BEGINNER[key]["name"], D.BEGINNER[key]["alg"], check_pll)

print("== F2L ==")
for cid, alg, group in D.F2L:
    run(cid, alg, check_f2l, target=None)

print("== OLL ==")
for num, alg, group, name in D.OLL:
    run(f"OLL {num:02d} {name}", alg, check_oll)

print("== PLL ==")
for pid, name, alg, group, zh in D.PLL:
    run(pid, alg, check_pll)

print("== 2x2 OLL ==")
for cid, name, alg, group, note in D.OLL_2:
    run(f"2x2 OLL {cid}", alg, check_2x2_oll)

print("== 2x2 PLL (layer method) ==")
for cid, name, alg, note in D.PLL_2:
    run(f"2x2 PLL {cid}", alg, check_2x2_pbl)

print("== 2x2 PBL (face-first) ==")
for cid, name, alg, note in D.PBL_2:
    run(f"2x2 PBL {cid}", alg, check_2x2_pbl)

print(f"\n{len(failures)} failures")
for label, alg, msg in failures:
    print(f"- {label}: {msg}\n    {alg}")
