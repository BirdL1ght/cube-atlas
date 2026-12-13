"""Raw algorithm data for the Cube Atlas.

Sources cross-checked while building:
- 3x3 F2L: CuberPal, "F2L Algorithms: All 41 Cases" (SpeedCubeDB numbering,
  algorithms checked on a simulator) — https://www.cuberpal.com/blog/f2l-algorithms
- 3x3 OLL / PLL: badmephisto's Speedcubing Guide, symbolic edition, as
  transcribed in adam-s/rubiks-cube — https://github.com/adam-s/rubiks-cube
- 2x2 layer / face-first: standard OCLL + Ortega PBL sets; PBL names and
  reference algorithms cross-checked against the Ortega PBL tables.
"""

from oll_canon import OLL_CANON


# ---------------------------------------------------------------------------
# 3x3 beginner layer-by-layer method
# ---------------------------------------------------------------------------
BEGINNER = {
    "corner_insert": {
        "name": "白角插入",
        "alg": "R U R' U'",
        "note": "把白角放在目标槽正上方，重复 1 / 3 / 5 次直到归位。",
    },
    "middle_right": {
        "name": "右槽棱块",
        "alg": "U R U' R' U' F' U F",
        "note": "棱块从顶面插入前右槽，色块先对齐右侧中心。",
    },
    "middle_left": {
        "name": "左槽棱块",
        "alg": "U' L' U L U F U' F'",
        "note": "棱块从顶面插入前左槽，色块先对齐左侧中心。",
    },
    "cross_line": {
        "name": "顶面十字 · 一字",
        "alg": "F R U R' U' F'",
        "setup_alg": "F U R U2 R' U' R U R' F'",
        "cross_only": True,
        "note": "黄色一字横放，做一次即可得到十字。",
    },
    "cross_l": {
        "name": "顶面十字 · 小拐角",
        "alg": "F U R U' R' F'",
        "setup_alg": "r U R' U R U2 r'",
        "cross_only": True,
        "note": "黄色拐角放在左上（后左），做一次即可得到十字。",
    },
    "cross_dot": {
        "name": "顶面十字 · 点",
        "alg": "F R U R' U' F'",
        "setup_alg": "y R U' R2 D' r U' r' D R2 U R'",
        "cross_only": True,
        "note": "点形先做一次，转成小拐角或一字，再按对应情况处理。",
    },
    "sune": {
        "name": "小鱼",
        "alg": "R U R' U R U2 R'",
        "note": "一个角块已朝上时使用；做完若没好，调整 U 再做一次。",
    },
    "antisune": {
        "name": "反小鱼",
        "alg": "R U2 R' U' R U' R'",
        "note": "小鱼的镜像情况；同样可以配合 U 调整反复使用。",
    },
    "corner_perm": {
        "name": "顶层角块归位",
        "alg": "R' F R' B2 R F' R' B2 R2",
        "note": "找一个已经到位的角块放在右前，调整 U 后执行。",
    },
    "edge_perm": {
        "name": "顶层棱块归位",
        "alg": "R U' R U R U R U' R' U' R2",
        "note": "三个棱块循环；已归位的棱块放后面，按方向选择执行或先做 U2。",
    },
}

# ---------------------------------------------------------------------------
# F2L — 41 cases, front-right slot. (id, algorithm, group)
# ---------------------------------------------------------------------------
F2L_GROUPS = {
    "basic": "基础插入",
    "top": "顶层 · 白朝侧",
    "up": "顶层 · 白朝上",
    "corner": "角在槽 · 棱在顶",
    "edge": "棱在槽 · 角在顶",
    "slot": "槽内错位",
}

F2L = [
    ("F2L 01", "U R U' R'", "basic"),
    ("F2L 02", "F R' F' R", "basic"),
    ("F2L 03", "F' U' F", "basic"),
    ("F2L 04", "R U R'", "basic"),
    ("F2L 05", "U' R U R' U2 R U' R'", "top"),
    ("F2L 06", "U' r U' R' U R U r'", "top"),
    ("F2L 07", "U' R U2 R' U' R U2 R'", "top"),
    ("F2L 08", "r' U2 R2 U R2 U r", "top"),
    ("F2L 09", "U' R U' R' U F' U' F", "top"),
    ("F2L 10", "U' R U R' U R U R'", "top"),
    ("F2L 11", "U' R U2 R' U F' U' F", "top"),
    ("F2L 12", "R U' R' U R U' R' U2 R U' R'", "top"),
    ("F2L 13", "y' U R' U R U' R' U' R", "top"),
    ("F2L 14", "U' R U' R' U R U R'", "top"),
    ("F2L 15", "M U r U' r' U' M'", "top"),
    ("F2L 16", "R U' R' U2 F' U' F", "top"),
    ("F2L 17", "R U2 R' U' R U R'", "up"),
    ("F2L 18", "y' R' U2 R U R' U' R", "up"),
    ("F2L 19", "U R U2 R' U R U' R'", "up"),
    ("F2L 20", "y' U' R' U2 R U' R' U R", "up"),
    ("F2L 21", "U2 R U R' U R U' R'", "up"),
    ("F2L 22", "r U' r' U2 r U r'", "up"),
    ("F2L 23", "U R U' R' U' R U' R' U R U' R'", "up"),
    ("F2L 24", "F U R U' R' F' R U' R'", "up"),
    ("F2L 25", "U' R' F R F' R U R'", "corner"),
    ("F2L 26", "U R U' R' F R' F' R", "corner"),
    ("F2L 27", "R U' R' U R U' R'", "corner"),
    ("F2L 28", "R U R' U' F R' F' R", "corner"),
    ("F2L 29", "R' F R F' U R U' R'", "corner"),
    ("F2L 30", "R U R' U' R U R'", "corner"),
    ("F2L 31", "U' R' F R F' R U' R'", "edge"),
    ("F2L 32", "U R U' R' U R U' R' U R U' R'", "edge"),
    ("F2L 33", "U' R U' R' U2 R U' R'", "edge"),
    ("F2L 34", "U R U R' U2 R U R'", "edge"),
    ("F2L 35", "U' R U R' U F' U' F", "edge"),
    ("F2L 36", "U F' U' F U' R U R'", "edge"),
    ("F2L 37", "R2 U2 F R2 F' U2 R' U R'", "slot"),
    ("F2L 38", "R U' R' U' R U R' U2 R U' R'", "slot"),
    ("F2L 39", "R U' R' U R U2 R' U R U' R'", "slot"),
    ("F2L 40", "r U' r' U2 r U r' R U R'", "slot"),
    ("F2L 41", "R U' R' r U' r' U2 r U r'", "slot"),
]

# ---------------------------------------------------------------------------
# OLL — 57 cases, keyed by the canonical OLL number.
# ---------------------------------------------------------------------------
OLL_GROUPS = {
    "dot": "点形",
    "ocll": "OCLL · 角块",
    "e": "E 形",
    "p": "P 形",
    "w": "W 形",
    "square": "方形",
    "l": "L 形",
    "fish": "鱼形",
    "awkward": "异形",
    "lightning": "闪电",
    "t": "T 形",
    "c": "C 形",
    "i": "I 形",
    "knight": "骑士",
}

# Canonical OLL 1-57, kept in oll_canon.py so the set can be audited alone.
OLL = OLL_CANON

# ---------------------------------------------------------------------------
# PLL — 21 cases.
# ---------------------------------------------------------------------------
PLL_GROUPS = {
    "edge3": "棱三循环",
    "edge2": "对棱交换",
    "corner3": "角块交换",
    "adj": "相邻角交换",
    "diag": "对角角交换",
    "g": "G 系列",
}

PLL = [
    ("Ua", "Ua", "(R U')(R U)(R U)(R U') R' U' R2", "edge3", "棱三循环 · 逆时针"),
    ("Ub", "Ub", "R2 U (R U R' U')(R' U')(R' U R')", "edge3", "棱三循环 · 顺时针"),
    ("Z", "Z", "M2 U M2 U M' U2 M2 U2 M' U2", "edge2", "对棱交换"),
    ("H", "H", "M2 U M2 U2 M2 U M2", "edge2", "四棱交换"),
    ("Aa", "Aa", "R' F R' B2 R F' R' B2 R2", "corner3", "角三循环"),
    ("Ab", "Ab", "R B' R F2 R' B R F2 R2", "corner3", "角三循环 · 反向"),
    ("E", "E", "R B' R' F R B R' F' R B R' F R B' R' F'", "corner3", "对角双交换"),
    ("Ra", "Ra", "(L U2 L' U2)(L F')(L' U' L U)(L F) L2 U", "adj", "相邻角交换 1"),
    ("Rb", "Rb", "(R' U2 R U2)(R' F)(R U R' U')(R' F') R2 U'", "adj", "相邻角交换 2"),
    ("Ja", "Ja", "(R' U L')(U2 R U' R' U2)(R L U')", "adj", "相邻角交换 3"),
    ("Jb", "Jb", "(R U R' F')[(R U R' U')(R' F)(R2 U' R') U']", "adj", "相邻角交换 4"),
    ("T", "T", "(R U R' U')(R' F)(R2 U' R') U' (R U R' F')", "adj", "相邻角棱交换"),
    ("F", "F", "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", "adj", "相邻角棱交换 2"),
    ("V", "V", "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2", "diag", "对角角交换 1"),
    ("Y", "Y", "F R U' R' U' (R U R' F')[(R U R' U')(R' F R F')]", "diag", "对角角交换 2"),
    ("Na", "Na", "[(L U' R) U2 (L' U R')][(L U' R) U2 (L' U R')] U", "diag", "对角 + 棱交换 1"),
    ("Nb", "Nb", "[(R' U L') U2 (R U' L)][(R' U L') U2 (R U' L)] U'", "diag", "对角 + 棱交换 2"),
    ("Ga", "Ga", "R2 U R' U R' U' R U' R2 D U' R' U R D'", "g", "G 系列 1"),
    ("Gb", "Gb", "R' U' R U D' R2 U R' U R U' R U' R2 D", "g", "G 系列 2"),
    ("Gc", "Gc", "R2 U' R U' R U R' U R2 D' U R U' R' D", "g", "G 系列 3"),
    ("Gd", "Gd", "R U R' U' D R2 U' R U' R' U R' U R2 D'", "g", "G 系列 4"),
]

# ---------------------------------------------------------------------------
# 2x2 — seven corner-orientation cases, shared by both methods.
# ---------------------------------------------------------------------------
OLL_2_GROUPS = {
    "sune": "小鱼系",
    "ocll": "OCLL",
    "adj": "相邻",
}

OLL_2 = [
    ("sune", "小鱼", "R U R' U R U2 R'", "sune", "一个角块已朝上"),
    ("antisune", "反小鱼", "R U2 R' U' R U' R'", "sune", "小鱼的镜像"),
    ("h", "H 形", "R U R' U R U' R' U R U2 R'", "ocll", "两对相邻角"),
    ("pi", "π 形", "R U2 R2 U' R2 U' R2 U2 R", "ocll", "两对对角角"),
    ("t", "T 形", "R U R' U' R' F R F'", "adj", "一对相邻角"),
    ("u", "U 形", "R2 D R' U2 R D' R' U2 R'", "adj", "一条边两角"),
    ("l", "L 形", "F' R U R' U' R' F R", "adj", "一个角朝上"),
]

# 2x2 layer method's PLL: only the top layer needs permuting.
PLL_2 = [
    ("adj", "相邻角交换", "R U R' U' R' F R2 U' R' U' R U R' F'", "已有一组同色边"),
    ("diag", "对角角交换", "F R U' R' U' R U R' F' R U R' U' R' F R F'", "没有同色边"),
]

# 2x2 face-first method's PBL: both layers may need permuting.
PBL_2 = [
    ("adj-adj", "双层相邻交换", "R2 U' B2 U2 R2 U' R2", "上下各有一组同色边"),
    ("adj-diag", "上邻下对", "R U' R F2 R' U R'", "上层一组同色边，下层无同色边"),
    ("diag-diag", "双层对角交换", "R2 F2 R2", "上下都没有同色边"),
    ("adj-solved", "上邻下好", "R U R' U' R' F R2 U' R' U' R U R' F'", "下层已复原，上层有同色边"),
    ("diag-solved", "上对下好", "F R U' R' U' R U R' F' R U R' U' R' F R F'", "下层已复原，上层无同色边"),
]
