"""Bittensor 10.5.0 testnet transport. SDK import and wallet access live in the CLI only."""
import asyncio
import ipaddress
import json
import secrets
import time
from typing import ClassVar, Tuple

from scoring import SEATS, Answer, accept, encode, fit, score, task

ENDPOINT = "wss://test.finney.opentensor.ai:443"


def test_only(chain, netuid):
    if (chain.network != "test" or chain.chain_endpoint != ENDPOINT or
            type(netuid) is not int or not 1 <= netuid <= 65535):
        raise ValueError("test-network-only")


def protocol(bt):
    # Concrete annotations are required by Axon.attach in SDK 10.5.0.
    class AdNetPrediction(bt.Synapse):
        query_text: str = ""
        answer_text: str = ""
        proof: str = ""
        required_hash_fields: ClassVar[tuple[str, ...]] = ("query_text",)
    return AdNetPrediction


def endpoint_ok(axon):
    try:
        ip = ipaddress.ip_address(axon.ip)
        return (axon.is_serving and ip.version == 4 and ip.is_global and
                not ip.is_multicast and 1024 < int(axon.port) < 65535)
    except (TypeError, ValueError):
        return False


def message(query_text, answer_text):
    return encode(["adnet-reply-test-v1", query_text, answer_text])


def challenge(seed, scene, netuid, miner, nonce):
    return encode(dict(network="test", netuid=netuid, seed=seed, scene=scene,
                       task=task(seed), miner=miner, nonce=nonce))


def handlers(cls, wallet, miner, netuid, allowed):
    def blacklist(synapse: cls) -> Tuple[bool, str]:
        blocked = getattr(synapse.dendrite, "hotkey", None) not in allowed
        return blocked, "not-allowed" if blocked else "ok"

    async def forward(synapse: cls) -> cls:
        # SDK default_verify checks the validator's signature, body hash and nonce.
        text = synapse.query_text
        if len(text) > 2048:
            raise ValueError("request-size")
        obj = json.loads(text)
        seed, scene, nonce = obj["seed"], obj["scene"], obj["nonce"]
        if (type(scene) is not int or scene not in range(3) or not isinstance(nonce, str)
                or len(nonce) != 32 or text != challenge(seed, scene, netuid, miner, nonce)):
            raise ValueError("task")
        p = fit(seed)[1][SEATS.index(miner)]
        answer = encode(dict(version="v1", miner=miner, batch=task(seed)["batch"], p=p))
        synapse.answer_text = answer
        synapse.proof = "0x" + wallet.hotkey.sign(message(text, answer)).hex()
        return synapse

    return forward, blacklist


def resolve(graph, hotkeys):
    if len(hotkeys) != 3 or len(set(hotkeys)) != 3:
        raise ValueError("seats")
    selected = []
    for seat, key in zip(SEATS, hotkeys):
        # Resolve by configured public identity every round; never assume UID == position.
        index = list(graph.hotkeys).index(key)
        uid, axon = int(graph.uids[index]), graph.axons[index]
        if axon.hotkey != key or not 0 <= uid <= 65535:
            raise ValueError("mapping")
        selected.append((seat, uid, key, axon))
    if len(set(row[1] for row in selected)) != 3:
        raise ValueError("duplicate-uid")
    return selected


async def query_one(bt, cls, client, netuid, seed, scene, seat):
    miner, uid, key, axon = seat
    q = task(seed)
    if not endpoint_ok(axon):
        return Answer(uid, miner, "unavailable")
    request = challenge(seed, scene, netuid, miner, secrets.token_hex(16))
    deadline = q["deadline_ms"] / 1000
    try:
        start = time.monotonic()
        response = await asyncio.wait_for(client.forward(
            axons=axon, synapse=cls(query_text=request), timeout=deadline,
            deserialize=False, run_async=True), timeout=deadline)
        ms = (time.monotonic() - start) * 1000
        if not response.is_success:
            return Answer(uid, miner, "timeout" if response.is_timeout else "unavailable")
        if (response.axon.hotkey != key or response.query_text != request or
                not 0 < len(response.answer_text) <= 2048 or len(response.proof) != 130):
            return Answer(uid, miner, "identity")
        signer = bt.Keypair(ss58_address=key)
        if not signer.verify(message(request, response.answer_text), response.proof):
            return Answer(uid, miner, "signature")
        # The validation service assigns the synthetic fee, not the responding miner.
        return accept(q, uid, miner, json.loads(response.answer_text), ms, cost=5)
    except (asyncio.TimeoutError, TimeoutError):
        return Answer(uid, miner, "timeout")
    except Exception:
        return Answer(uid, miner, "invalid-response")


def publish(chain, wallet, netuid, seats, report, submit):
    test_only(chain, netuid)
    if not submit:
        return "dry-run"
    if report["state"] != "ready":
        return "withheld"
    graph = chain.metagraph(netuid=netuid, lite=True)
    now = resolve(graph, [row[2] for row in seats])
    if [x[:3] for x in now] != [x[:3] for x in seats]:
        return "mapping-changed"
    owner = wallet.hotkey.ss58_address
    if owner not in graph.hotkeys or not bool(graph.validator_permit[list(graph.hotkeys).index(owner)]):
        return "no-permit"
    models = report["models"]
    if [(m["id"],m["uid"]) for m in models] != [(row[0],row[1]) for row in seats]:
        return "mapping-changed"
    positive = [m for m in models if m["weight"] > 0]
    minimum = chain.min_allowed_weights(netuid=netuid)
    limit = chain.max_weight_limit(netuid=netuid)
    if (not positive or minimum is None or limit is None or len(positive) < int(minimum)
            or any(m["weight"] > float(limit) or m["status"] != "accepted" for m in positive)):
        return "subnet-limits"
    test_only(chain, netuid)
    result = chain.set_weights(wallet=wallet, netuid=netuid, uids=[m["uid"] for m in positive],
                               weights=[m["weight"] for m in positive], max_attempts=1,
                               wait_for_inclusion=True, wait_for_finalization=True)
    return "sdk-accepted" if result.success else "sdk-rejected"


async def validate_round(bt, cls, chain, wallet, client, netuid, hotkeys, seed, scene, submit=False):
    test_only(chain, netuid)
    graph = chain.metagraph(netuid=netuid, lite=True)
    key = wallet.hotkey.ss58_address
    if key in hotkeys or key not in graph.hotkeys:
        raise ValueError("validator-identity")
    seats = resolve(graph, hotkeys)
    answers = await asyncio.gather(*(
        query_one(bt, cls, client, netuid, seed, scene, seat) for seat in seats))
    report = score(seed, scene, answers)
    report["localOnly"] = False
    report["netuid"] = netuid
    report["submission"] = publish(chain, wallet, netuid, seats, report, submit)
    report["chainSubmitted"] = report["submission"] == "sdk-accepted"
    return report


def run_miner(bt, cls, chain, wallet, args):
    test_only(chain, args.netuid)
    allowed = set()

    def refresh():
        graph = chain.metagraph(netuid=args.netuid, lite=True)
        if args.validator not in graph.hotkeys or wallet.hotkey.ss58_address not in graph.hotkeys:
            raise ValueError("membership")
        if args.validator == wallet.hotkey.ss58_address:
            raise ValueError("self")
        allowed.add(args.validator)

    refresh()
    forward, blacklist = handlers(cls, wallet, args.seat, args.netuid, allowed)
    axon = bt.Axon(wallet=wallet, ip="0.0.0.0", port=args.port,
                   external_ip=args.external_ip, external_port=args.port)
    axon.attach(forward_fn=forward, blacklist_fn=blacklist)
    axon.start()
    try:
        # SDK 10.5.0 starts Uvicorn in a background thread. Axon.started alone
        # reports thread launch, not successful binding. Do not publish too early.
        timeout = time.monotonic() + 10
        while not axon.fast_server.started:
            if time.monotonic() >= timeout:
                raise RuntimeError("listen-timeout")
            time.sleep(0.05)
        if args.advertise_test:
            test_only(chain, args.netuid)
            result = chain.serve_axon(netuid=args.netuid, axon=axon,
                                      wait_for_inclusion=True, wait_for_finalization=True)
            if not result.success:
                raise RuntimeError("serve")
        print(encode(dict(network="test", miner=args.seat, listening=True,
                          advertiseRequested=args.advertise_test)), flush=True)
        while True:
            time.sleep(args.interval)
            if axon.fast_server.should_exit:
                raise RuntimeError("listener-exit")
            refresh()
    finally:
        allowed.clear()
        axon.stop()
