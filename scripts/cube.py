"""Small, dependency-free Rubik's cube model used to validate algorithms and
render the case diagrams on the Cube Atlas website.

Coordinates are right-handed: +x is R, +y is U, +z is F.  Stickers are keyed by
their cubie position and outward normal, so whole-cube rotations and wide moves
come out naturally.
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from typing import Iterable

FACES = ("U", "D", "F", "B", "R", "L")
NORMALS = {
    "U": (0, 1, 0),
    "D": (0, -1, 0),
    "F": (0, 0, 1),
    "B": (0, 0, -1),
    "R": (1, 0, 0),
    "L": (-1, 0, 0),
}
COLORS = {
    "U": "Y",  # yellow last layer
    "D": "W",  # white cross
    "F": "G",
    "R": "R",
    "B": "B",
    "L": "O",
}
NORMAL_COLOR = {NORMALS[face]: COLORS[face] for face in FACES}
COLOR_NAME = {
    "Y": "yellow",
    "W": "white",
    "G": "green",
    "R": "red",
    "B": "blue",
    "O": "orange",
}

# axis, layer predicate, quarter turns (+1 = +90 degrees around +axis)
MOVES = {
    # Clockwise as seen from outside the face.  Positive rotations follow the
    # right-hand rule, so +x/+y/+z faces turn negative and their opposites turn
    # positive.
    "U": ("y", lambda x, y, z: y == 1, -1),
    "D": ("y", lambda x, y, z: y == -1, 1),
    "R": ("x", lambda x, y, z: x == 1, -1),
    "L": ("x", lambda x, y, z: x == -1, 1),
    "F": ("z", lambda x, y, z: z == 1, -1),
    "B": ("z", lambda x, y, z: z == -1, 1),
    # Slices follow the face they sit next to: M follows L, E follows D, S
    # follows F.
    "M": ("x", lambda x, y, z: x == 0, 1),
    "E": ("y", lambda x, y, z: y == 0, 1),
    "S": ("z", lambda x, y, z: z == 0, -1),
    "r": ("x", lambda x, y, z: x >= 0, -1),
    "l": ("x", lambda x, y, z: x <= 0, 1),
    "u": ("y", lambda x, y, z: y >= 0, -1),
    "d": ("y", lambda x, y, z: y <= 0, 1),
    "f": ("z", lambda x, y, z: z >= 0, -1),
    "b": ("z", lambda x, y, z: z <= 0, 1),
    "x": ("x", lambda x, y, z: True, -1),
    "y": ("y", lambda x, y, z: True, -1),
    "z": ("z", lambda x, y, z: True, -1),
}
FACE_MOVES = set("UDLRFBMESxyzrlu dfb".replace(" ", ""))

State = dict[tuple[int, int, int, int, int, int], str]


def rotate_vec(v: tuple[int, int, int], axis: str, quarter: int) -> tuple[int, int, int]:
    """Rotate an integer vector by quarter*90 degrees around an axis."""
    x, y, z = v
    q = quarter % 4
    if q == 0:
        return (x, y, z)
    if q == 1:
        if axis == "x":
            return (x, -z, y)
        if axis == "y":
            return (z, y, -x)
        if axis == "z":
            return (-y, x, z)
    if q == 2:
        if axis == "x":
            return (x, -y, -z)
        if axis == "y":
            return (-x, y, -z)
        if axis == "z":
            return (-x, -y, z)
    if q == 3:
        if axis == "x":
            return (x, z, -y)
        if axis == "y":
            return (-z, y, x)
        if axis == "z":
            return (y, -x, z)
    raise ValueError(f"bad rotation {axis} {quarter}")


def solved_state(n: int = 3) -> State:
    coords = range(-1, 2) if n == 3 else (-1, 1)
    state: State = {}
    for x in coords:
        for y in coords:
            for z in coords:
                for face, normal in NORMALS.items():
                    nx, ny, nz = normal
                    # A sticker exists only on the outward surface for its normal.
                    if (nx and x == nx) or (ny and y == ny) or (nz and z == nz):
                        state[(x, y, z, nx, ny, nz)] = NORMAL_COLOR[normal]
    return state


def apply_move(state: State, move: str, amount: int = 1) -> State:
    """Apply a single move. amount is 1, 2 or 3 (3 == prime)."""
    if move not in MOVES:
        raise ValueError(f"unknown move: {move}")
    axis, predicate, direction = MOVES[move]
    quarter = direction * amount
    moved: State = {}
    for key, color in state.items():
        x, y, z, nx, ny, nz = key
        if predicate(x, y, z):
            px, py, pz = rotate_vec((x, y, z), axis, quarter)
            qx, qy, qz = rotate_vec((nx, ny, nz), axis, quarter)
            moved[(px, py, pz, qx, qy, qz)] = color
        else:
            moved[key] = color
    return moved


def parse_algorithm(algorithm: str) -> list[tuple[str, int]]:
    """Parse an algorithm into (face, amount) pairs. Punctuation is ignored."""
    clean = (
        algorithm.replace("’", "'")
        .replace("‘", "'")
        .replace("×", " ")
        .replace(",", " ")
        .replace("(", " ")
        .replace(")", " ")
        .replace("[", " ")
        .replace("]", " ")
        .replace("{", " ")
        .replace("}", " ")
    )
    tokens = clean.split()
    parsed: list[tuple[str, int]] = []
    for raw in tokens:
        token = raw.strip()
        if not token or token in {"/", "+"}:
            continue
        if token.lower() in {"rw", "lw", "uw", "dw", "fw", "bw"}:
            move = token[0].lower()
            suffix = token[2:]
        else:
            move = token[0]
            suffix = token[1:]
            # Lowercase face letters are wide turns (r, u, f ...); uppercase
            # letters are single-layer turns.  Never fold R into r.
            if move.isupper() and move not in MOVES:
                raise ValueError(f"unsupported token {raw!r} in {algorithm!r}")
            if move.islower() and move not in MOVES:
                raise ValueError(f"unsupported token {raw!r} in {algorithm!r}")
        if move not in MOVES:
            raise ValueError(f"unsupported token {raw!r} in {algorithm!r}")
        if suffix in {"", "1"}:
            amount = 1
        elif suffix in {"'", "3"}:
            amount = 3
        elif suffix in {"2", "2'", "'2"}:
            amount = 2
        else:
            raise ValueError(f"unsupported suffix {suffix!r} in {raw!r}")
        parsed.append((move, amount))
    return parsed


def invert_algorithm(algorithm: str) -> str:
    parsed = parse_algorithm(algorithm)
    inv = []
    for move, amount in reversed(parsed):
        inv_amount = (4 - amount) % 4 or 4
        suffix = "" if inv_amount == 1 else "2" if inv_amount == 2 else "'"
        inv.append(f"{move}{suffix}")
    return " ".join(inv)


def apply_algorithm(state: State, algorithm: str) -> State:
    for move, amount in parse_algorithm(algorithm):
        state = apply_move(state, move, amount)
    return state


def _transpose(m: tuple[int, ...]) -> tuple[int, ...]:
    return tuple(m[c * 3 + r] for r in range(3) for c in range(3))


def apply_algorithm_view(state: State, algorithm: str) -> tuple[State, tuple[int, ...]]:
    """Execute an algorithm with a moving hold.

    Whole-cube rotations turn the physical cube and change the frame in which
    later face letters are interpreted.  This is what makes ``x``/``y``/``z``
    in published algorithms behave like they do in your hands; treating them as
    plain world-axis turns silently corrupts every later move.
    """
    frame = (1, 0, 0, 0, 1, 0, 0, 0, 1)
    for move, amount in parse_algorithm(algorithm):
        if move in "xyz":
            axis, _, direction = MOVES[move]
            turn = _axis_matrix(axis, direction * amount)
            state = transform_state(state, turn)
            frame = _mat_mul(turn, frame)
        else:
            inverse_frame = _transpose(frame)
            cube_state = transform_state(state, inverse_frame)
            cube_state = apply_move(cube_state, move, amount)
            state = transform_state(cube_state, frame)
    return state, frame


def algorithm_tokens(algorithm: str) -> list[str]:
    return [f"{m}{'' if a == 1 else '2' if a == 2 else chr(39)}" for m, a in parse_algorithm(algorithm)]


def is_solved(state: State, n: int = 3) -> bool:
    return state == solved_state(n)


def face_color(state: State, face: str) -> str:
    nx, ny, nz = NORMALS[face]
    x = nx
    y = ny
    z = nz
    return state[(x, y, z, nx, ny, nz)]


def centers(state: State) -> dict[str, str]:
    return {face: face_color(state, face) for face in FACES}


def _face_arrays_3(state: State) -> dict[str, list[list[str]]]:
    grids: dict[str, list[list[str]]] = {face: [["?"] * 3 for _ in range(3)] for face in FACES}
    for r in range(3):
        for c in range(3):
            # U: row 0 is back, row 2 is front
            grids["U"][r][c] = state[(c - 1, 1, r - 1, 0, 1, 0)]
            # F: row 0 is top
            grids["F"][r][c] = state[(c - 1, 1 - r, 1, 0, 0, 1)]
            # R: col 0 is front
            grids["R"][r][c] = state[(1, 1 - r, 1 - c, 1, 0, 0)]
            # B: col 0 is cube-right
            grids["B"][r][c] = state[(1 - c, 1 - r, -1, 0, 0, -1)]
            # L: col 0 is back
            grids["L"][r][c] = state[(-1, 1 - r, c - 1, -1, 0, 0)]
            # D: row 0 is front, viewed from below
            grids["D"][r][c] = state[(c - 1, -1, 1 - r, 0, -1, 0)]
    return grids


def _face_arrays_2(state: State) -> dict[str, list[list[str]]]:
    grids: dict[str, list[list[str]]] = {face: [["?"] * 2 for _ in range(2)] for face in FACES}
    for r in range(2):
        for c in range(2):
            grids["U"][r][c] = state[(2 * c - 1, 1, 2 * r - 1, 0, 1, 0)]
            grids["F"][r][c] = state[(2 * c - 1, 1 - 2 * r, 1, 0, 0, 1)]
            grids["R"][r][c] = state[(1, 1 - 2 * r, 1 - 2 * c, 1, 0, 0)]
            grids["B"][r][c] = state[(1 - 2 * c, 1 - 2 * r, -1, 0, 0, -1)]
            grids["L"][r][c] = state[(-1, 1 - 2 * r, 2 * c - 1, -1, 0, 0)]
            grids["D"][r][c] = state[(2 * c - 1, -1, 1 - 2 * r, 0, -1, 0)]
    return grids


def face_arrays(state: State, n: int = 3) -> dict[str, list[list[str]]]:
    return _face_arrays_3(state) if n == 3 else _face_arrays_2(state)


def _mat_mul(a: tuple[int, ...], b: tuple[int, ...]) -> tuple[int, ...]:
    return tuple(sum(a[r * 3 + k] * b[k * 3 + c] for k in range(3)) for r in range(3) for c in range(3))


def _mat_vec(m: tuple[int, ...], v: tuple[int, int, int]) -> tuple[int, int, int]:
    x, y, z = v
    return (
        m[0] * x + m[1] * y + m[2] * z,
        m[3] * x + m[4] * y + m[5] * z,
        m[6] * x + m[7] * y + m[8] * z,
    )


def _axis_matrix(axis: str, quarter: int) -> tuple[int, ...]:
    return tuple(rotate_vec((1 if i == 0 else 0, 1 if i == 1 else 0, 1 if i == 2 else 0), axis, quarter)[j] for i in range(3) for j in range(3))


def all_rotations() -> list[tuple[int, ...]]:
    ident = (1, 0, 0, 0, 1, 0, 0, 0, 1)
    steps = [_axis_matrix(axis, 1) for axis in "xyz"]
    seen = {ident}
    queue = deque([ident])
    while queue:
        current = queue.popleft()
        for step in steps:
            nxt = _mat_mul(step, current)
            if nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return sorted(seen)


ROTATIONS = all_rotations()


def transform_state(state: State, matrix: tuple[int, ...]) -> State:
    out: State = {}
    for (x, y, z, nx, ny, nz), color in state.items():
        p = _mat_vec(matrix, (x, y, z))
        q = _mat_vec(matrix, (nx, ny, nz))
        out[(p[0], p[1], p[2], q[0], q[1], q[2])] = color
    return out


def standard_orientation(state: State) -> tuple[int, ...]:
    """Return the whole-cube rotation matrix that standardises the centers."""
    target = {"U": "Y", "D": "W", "F": "G", "R": "R", "B": "B", "L": "O"}
    for matrix in ROTATIONS:
        if centers(transform_state(state, matrix)) == target:
            return matrix
    raise ValueError("could not orient cube to the standard color scheme")


def orient_to_standard(state: State) -> State:
    """Rotate the whole cube so U=yellow, D=white, F=green, R=red."""
    return transform_state(state, standard_orientation(state))


def f2l_solved(state: State, n: int = 3) -> bool:
    """True when the first two layers are solved relative to the centers."""
    for (x, y, z, nx, ny, nz), color in state.items():
        if y <= 0 and color != state[(nx, ny, nz, nx, ny, nz)]:
            return False
    return True


def ll_oriented(state: State) -> bool:
    u = state[(0, 1, 0, 0, 1, 0)]
    return all(color == u for (x, y, z, nx, ny, nz), color in state.items() if ny == 1)


def ll_solved(state: State) -> bool:
    return all(
        color == state[(nx, ny, nz, nx, ny, nz)]
        for (x, y, z, nx, ny, nz), color in state.items()
        if y == 1
    )


def setup_for(algorithm: str, n: int = 3) -> State:
    state = apply_algorithm(solved_state(n), invert_algorithm(algorithm))
    return orient_to_standard(state) if n == 3 else state


F2L_SLOTS = {
    "FR": ((1, -1, 1), (1, 0, 1)),
    "FL": ((-1, -1, 1), (-1, 0, 1)),
    "BR": ((1, -1, -1), (1, 0, -1)),
    "BL": ((-1, -1, -1), (-1, 0, -1)),
}


def check_f2l(
    algorithm: str, target: str | None = "FR"
) -> tuple[bool, str]:
    """Validate an F2L algorithm.

    ``target`` is the slot the pair belongs in.  ``None`` auto-detects a slot,
    which also accepts algorithms that solve the back slots after a rotation.
    """
    raw, _ = apply_algorithm_view(solved_state(3), invert_algorithm(algorithm))
    state = orient_to_standard(raw)
    candidates = list(F2L_SLOTS) if target is None else [target]
    for name in candidates:
        corner, edge = F2L_SLOTS[name]
        targets = {corner, edge}
        ok = True
        for (x, y, z, nx, ny, nz), color in state.items():
            if (x, y, z) in targets or y == 1:
                continue
            if color != NORMAL_COLOR[(nx, ny, nz)]:
                ok = False
                break
        if not ok:
            continue
        result, _ = apply_algorithm_view(state, algorithm)
        result = orient_to_standard(result)
        if result != solved_state(3):
            return False, "algorithm does not solve its setup"
        return True, f"ok ({name})"
    return False, f"disturbs a slot other than {target or 'any F2L slot'}"


def check_oll(algorithm: str) -> tuple[bool, str]:
    state = apply_algorithm(solved_state(3), invert_algorithm(algorithm))
    if not f2l_solved(state):
        return False, "F2L is not intact"
    if ll_oriented(state):
        return False, "U face is already oriented"
    result = apply_algorithm(state, algorithm)
    if result != solved_state(3):
        return False, "algorithm does not solve its setup"
    return True, "ok"


def check_pll(algorithm: str) -> tuple[bool, str]:
    state = apply_algorithm(solved_state(3), invert_algorithm(algorithm))
    if not f2l_solved(state):
        return False, "F2L is not intact"
    if not ll_oriented(state):
        return False, "U face is not oriented"
    if ll_solved(state):
        return False, "last layer is already solved"
    result = apply_algorithm(state, algorithm)
    if result != solved_state(3):
        return False, "algorithm does not solve its setup"
    return True, "ok"


def check_2x2_oll(algorithm: str) -> tuple[bool, str]:
    state = apply_algorithm(solved_state(2), invert_algorithm(algorithm))
    # First layer must be solved: every sticker at y=-1.
    for (x, y, z, nx, ny, nz), color in state.items():
        if y == -1 and color != NORMAL_COLOR[(nx, ny, nz)]:
            return False, "first layer is not intact"
    if all(color == "Y" for (x, y, z, nx, ny, nz), color in state.items() if ny == 1):
        return False, "U face is already oriented"
    if apply_algorithm(state, algorithm) != solved_state(2):
        return False, "algorithm does not solve its setup"
    return True, "ok"


def check_2x2_pbl(algorithm: str) -> tuple[bool, str]:
    state = apply_algorithm(solved_state(2), invert_algorithm(algorithm))
    if not all(color == "Y" for (x, y, z, nx, ny, nz), color in state.items() if ny == 1):
        return False, "U face is not oriented"
    if not all(color == "W" for (x, y, z, nx, ny, nz), color in state.items() if ny == -1):
        return False, "D face is not oriented"
    if state == solved_state(2):
        return False, "cube is already solved"
    if apply_algorithm(state, algorithm) != solved_state(2):
        return False, "algorithm does not solve its setup"
    return True, "ok"


def check_2x2_first_layer(algorithm: str) -> tuple[bool, str]:
    state = apply_algorithm(solved_state(2), invert_algorithm(algorithm))
    if apply_algorithm(state, algorithm) != solved_state(2):
        return False, "algorithm does not solve its setup"
    return True, "ok"


def case_signature(state: State, n: int = 3, include_middle: bool = True) -> tuple:
    grids = face_arrays(state, n)
    return tuple(tuple(tuple(row) for row in grids[face]) for face in FACES)


if __name__ == "__main__":
    # A few sanity checks for the engine itself.
    for move in ["R", "U", "F", "L", "D", "B"]:
        state = solved_state(3)
        for _ in range(4):
            state = apply_move(state, move)
        assert is_solved(state), f"{move} x4 should be identity"
    for alg in ["R U R' U'", "F R U R' U' F'", "R U R' U R U2 R'"]:
        state = apply_algorithm(solved_state(3), alg)
        assert apply_algorithm(state, invert_algorithm(alg)) == solved_state(3)
    print("cube engine sanity checks passed")
