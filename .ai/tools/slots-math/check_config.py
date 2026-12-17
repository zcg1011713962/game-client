"""Validate a reusable line-slots JSON config and estimate its RTP.

Usage: python .ai/tools/slots-math/check_config.py CONFIG.json --spins 200000
The exact RTP calculation assumes independent symbol draws for each reel cell.
"""

import argparse
import json
import random
from pathlib import Path


def validate(config):
    assert config["schemaVersion"] == 1, "unsupported schema version"
    assert isinstance(config["gameId"], int) and config["gameId"] > 0
    assert isinstance(config["configVersion"], int) and config["configVersion"] > 0
    columns = config["columns"]
    rows = config["rows"]
    assert 3 <= columns <= 8 and 2 <= rows <= 5
    lines = config["paylines"]
    assert 1 <= len(lines) <= 100
    assert len({tuple(line) for line in lines}) == len(lines), "duplicate payline"
    assert all(len(line) == columns and all(isinstance(row, int) and 0 <= row < rows for row in line) for line in lines)
    bets = config["betCoins"]
    assert bets and bets == sorted(set(bets)) and all(isinstance(bet, int) and bet > 0 and bet % len(lines) == 0 for bet in bets)
    symbols = config["symbols"]
    ids = [symbol["id"] for symbol in symbols]
    assert ids and len(ids) == len(set(ids)) and all(isinstance(symbol_id, int) and symbol_id > 0 for symbol_id in ids)
    for symbol in symbols:
        pays = symbol["pays"]
        assert set(pays) == {str(n) for n in range(3, columns + 1)}
        values = [pays[str(n)] for n in range(3, columns + 1)]
        assert all(isinstance(value, int) and value >= 0 for value in values)
        assert values == sorted(values), "payout must increase with match length"
    weights = config["reelWeights"]
    assert len(weights) == columns
    for reel in weights:
        assert set(reel) == {str(symbol_id) for symbol_id in ids}
        assert all(isinstance(weight, int) and weight >= 0 for weight in reel.values())
        assert sum(reel.values()) > 0
    assert isinstance(config["maxPayoutCoins"], int) and config["maxPayoutCoins"] > 0
    assert 0 <= config["targetRtpBps"] <= 10000
    assert 0 <= config["rtpToleranceBps"] <= 10000
    assert config["maxPayoutCoins"] <= 9223372036854775807
    max_line_multiplier = max(symbol["pays"][str(columns)] for symbol in symbols)
    assert bets[-1] // len(lines) * len(lines) * max_line_multiplier <= 9223372036854775807


def probability(config, reel_index, symbol_id):
    weights = config["reelWeights"][reel_index]
    return weights[str(symbol_id)] / sum(weights.values())


def exact_rtp(config):
    # A given payline has one sampled cell per reel. Line overlap does not
    # affect expected value, so line expectations can be summed directly.
    total = 0.0
    for symbol in config["symbols"]:
        symbol_id = symbol["id"]
        prefix = 1.0
        for match_count in range(1, config["columns"] + 1):
            prefix *= probability(config, match_count - 1, symbol_id)
            if match_count < 3:
                continue
            exact_match = prefix
            if match_count < config["columns"]:
                exact_match *= 1 - probability(config, match_count, symbol_id)
            total += exact_match * symbol["pays"][str(match_count)]
    return total


def sample_symbol(rng, reel):
    total = sum(reel.values())
    value = rng.randrange(total)
    for symbol_id, weight in reel.items():
        value -= weight
        if value < 0:
            return int(symbol_id)
    raise AssertionError("invalid reel weights")


def spin(config, rng, bet):
    matrix = [[sample_symbol(rng, config["reelWeights"][column]) for _ in range(config["rows"])] for column in range(config["columns"])]
    pays = {symbol["id"]: symbol["pays"] for symbol in config["symbols"]}
    line_bet = bet // len(config["paylines"])
    win = 0
    for line in config["paylines"]:
        symbol_id = matrix[0][line[0]]
        matched = 1
        while matched < config["columns"] and matrix[matched][line[matched]] == symbol_id:
            matched += 1
        if matched >= 3:
            win += line_bet * pays[symbol_id][str(matched)]
    return min(win, config["maxPayoutCoins"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("config", type=Path)
    parser.add_argument("--spins", type=int, default=200000)
    parser.add_argument("--seed", type=int, default=20261216)
    args = parser.parse_args()
    config = json.loads(args.config.read_text(encoding="utf-8"))
    validate(config)
    assert args.spins > 0
    theoretical = exact_rtp(config)
    rng = random.Random(args.seed)
    bet = config["betCoins"][0]
    total_win = 0
    max_observed = 0
    winning_spins = 0
    for _ in range(args.spins):
        win = spin(config, rng, bet)
        total_win += win
        max_observed = max(max_observed, win)
        winning_spins += win > 0
    report = {
        "gameId": config["gameId"],
        "configVersion": config["configVersion"],
        "spins": args.spins,
        "seed": args.seed,
        "betCoins": bet,
        "targetRtpBps": config["targetRtpBps"],
        "exactRtpBpsBeforeCap": round(theoretical * 10000, 2),
        "simulatedRtpBpsAfterCap": round(total_win / (args.spins * bet) * 10000, 2),
        "winningSpinRateBps": round(winning_spins / args.spins * 10000, 2),
        "maxObservedWinCoins": max_observed,
        "maxPayoutCoins": config["maxPayoutCoins"],
        "withinTargetTolerance": abs(theoretical * 10000 - config["targetRtpBps"]) <= config["rtpToleranceBps"],
    }
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if not report["withinTargetTolerance"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
