"""Deterministic, synthetic AdNet scoring. No external packages or connectivity."""
from dataclasses import dataclass
from hashlib import sha256
import json
import math

SEATS = ("M01", "M02", "M03")
SCENES = ("公园慢跑", "节奏训练", "雨后街道")
STYLES = ("缓震", "透气", "抓地")
ASSETS = ("A1", "B2", "C1")
CHANCE = (.094, .021, .013, .027, .058, .009, .036, .016, .042)


def encode(x):
    return json.dumps(x, ensure_ascii=True, allow_nan=False, sort_keys=True, separators=(",", ":"))


def task(seed):
    if type(seed) is not int or not 1 <= seed <= 999999:
        raise ValueError("seed")
    return dict(protocol="adnet.net-first.v1", batch=f"B{seed}-A1B2C1",
                scenes=["jog", "tempo", "rain"], assets=list(ASSETS), deadline_ms=1000, cap_milli_cny=5)


def sample(seed, count):
    def draw():
        nonlocal seed
        seed = (1664525 * seed + 1013904223) & 0xffffffff
        return seed / 4294967296
    for _ in range(count):
        slot = int(draw() * 3) * 3 + int(draw() * 3)
        yield slot, int(draw() < CHANCE[slot])


def fit(seed):
    cells = [[0, 0] for _ in range(9)]
    ads = [[0, 0] for _ in range(3)]
    for index, y in sample(seed, 18000):
        for group in (cells[index], ads[index % 3]):
            group[0] += y
            group[1] += 1
    base = sum(x for x, _ in cells) / 18000

    def rate(pair):
        return (pair[0] + 100 * base) / (pair[1] + 100)

    grid = tuple(map(rate, cells))
    grids = (grid, tuple(rate(ads[i % 3]) for i in range(9)), tuple(min(1, 2.1 * p) for p in grid))
    return base, grids


@dataclass(frozen=True)
class Answer:
    uid: int
    miner: str
    status: str
    grid: tuple = (None,) * 9


def valid(p):
    return type(p) in (float, int) and 0 <= p <= 1 and math.isfinite(p)


def accept(q, uid, miner, reply, ms, cost=5):
    def reject(status):
        return Answer(uid, miner, status)

    if not isinstance(reply, dict) or reply.get("miner") != miner:
        return reject("identity")
    if reply.get("batch") != q["batch"] or reply.get("version") != "v1":
        return reject("batch")
    if not math.isfinite(ms) or not 0 <= ms <= q["deadline_ms"]:
        return reject("timeout")
    if type(cost) is not int or not 0 <= cost <= q["cap_milli_cny"]:
        return reject("cost")
    p = reply.get("p")
    if not isinstance(p, list) or len(p) != 9 or not all(valid(x) for x in p):
        return reject("invalid-grid")
    return Answer(uid, miner, "accepted", tuple(p))


def replay(grid, rows):
    loss = 0.0
    for index, y in rows:
        loss += (grid[index] - y) ** 2
    return round(loss / len(rows), 9)


def recheck(grid, cells):
    # Count negative and positive labels separately. No shared score accumulators.
    loss = sum(zeros * p ** 2 + ones * (1 - p) ** 2 for p, (zeros, ones) in zip(grid, cells))
    return round(loss / sum(z + o for z, o in cells), 9)


def score(seed, scene, answers):
    q = task(seed)
    answers = tuple(answers)
    if (tuple(a.miner for a in answers) != SEATS or len({a.uid for a in answers}) != 3
            or any(type(a.uid) is not int or a.uid < 0 for a in answers)
            or type(scene) is not int or scene not in range(3)):
        raise ValueError("assignment")
    # Seal immutable replies before generating the test rows.
    digest = sha256(encode([q, [vars(x) for x in answers]]).encode()).hexdigest()
    base = fit(seed)[0]
    rows = tuple(sample(seed + 1000000, 9000))
    counts = [[0, 0] for _ in range(9)]
    for index, y in sample(seed + 1000000, 9000):
        counts[index][y] += 1
    ref = replay([base] * 9, rows)
    conflict = ref != recheck([base] * 9, counts)
    models = []
    for ans in answers:
        ok = ans.status == "accepted"
        if ok and (len(ans.grid) != 9 or not all(map(valid, ans.grid))):
            raise ValueError("unverified")
        loss = replay(ans.grid, rows) if ok else None
        check = recheck(ans.grid, counts) if ok else None
        conflict |= loss != check
        skill = max(0, 1 - loss / ref) if ok and ref > 0 else 0
        models.append(dict(id=ans.miner, uid=ans.uid, status=ans.status, grid=list(ans.grid),
                           covered=9 if ok else 0, answered=len(rows) if ok else 0,
                           loss=loss, recheck=check, skill=skill))
    total = sum(m["skill"] for m in models)
    state = "frozen" if conflict else "ready" if total > 0 else "baseline"
    for m in models:
        m["weight"] = m["skill"] / total if state == "ready" else 0
        m["skill"] = round(m["skill"], 9)
    estimates = []
    for j, asset in enumerate(ASSETS):
        p = sum(m["weight"] * m["grid"][scene*3+j] for m in models if m["weight"]) if state == "ready" else None
        estimates.append(dict(id=asset, format=STYLES[j], p=p))
    chosen = max(estimates, key=lambda x: x["p"])["id"] if state == "ready" else None
    return dict(protocol=q["protocol"], task=q, seed=seed, scene=scene, network="test", state=state,
                seal=digest, baseline=ref, baseRate=base, models=models, chosen=chosen,
                estimates=estimates, heldOutRows=len(rows), trainingRows=18000, costSimulated=True,
                request=dict(scene=SCENES[scene], slot="产品信息流", assets=list(ASSETS)),
                localOnly=True, chainSubmitted=False, submission="dry-run")


def offline(seed=731, scene=0):
    q = task(seed)
    grids = fit(seed)[1]
    answers = [accept(q, i, seat, dict(miner=seat, version="v1", batch=q["batch"], p=list(grids[i])), 0)
               for i, seat in enumerate(SEATS)]
    return score(seed, scene, answers)
