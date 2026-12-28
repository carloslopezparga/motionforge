"""Prices given by the model of quant-vol-stack, to check the calculator of the workshop against.

    python tests/fixtures/price_cases.py ../quant-vol-stack > tests/fixtures/price-cases.json

It needs the environment of that repository (numpy, scipy, pandas).
"""
import json
import math
import random
import sys
from pathlib import Path

repo = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(repo))
from volstack.model import TWAP_S  # noqa: E402
from volstack.pricing import p_up, twap_effective_variance  # noqa: E402

nu = json.loads((repo / "models/model.json").read_text())["tcal"]["nu"]
rnd = random.Random(7)
cases = []
for minutes in range(1, 15):
    for _ in range(8):
        edge, hourly = round(rnd.uniform(-0.4, 0.4), 2), round(rnd.uniform(0.2, 1.2), 2)
        variance = twap_effective_variance((hourly / 100) ** 2 / 3600, minutes * 60.0, TWAP_S)
        price = math.exp(edge / 100)            # against a price to beat of 1
        cases.append({
            "edge": edge, "minutes": minutes, "hourly": hourly,
            "up": round(float(p_up(price, 1.0, variance, float(nu[str(minutes)]))), 9),
            "upNormal": round(float(p_up(price, 1.0, variance, math.inf)), 9),
        })
print(json.dumps(cases, separators=(",", ":")))
