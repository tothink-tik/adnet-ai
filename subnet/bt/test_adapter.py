"""Standard-library-only checks. No SDK import, live keys, socket listeners or network calls."""
import asyncio
import contextlib
from hashlib import sha512
import io
import json
import sys
from types import SimpleNamespace as NS
import unittest
from unittest.mock import patch

import adapter
import scoring
import transport

KEYS = ["worker-A", "worker-B", "worker-C"]


class StubKey:
    """Deterministic test double only. It is not used by the SDK adapter."""
    def __init__(self, ss58_address):
        self.ss58_address = ss58_address

    def sign(self, message):
        return sha512((self.ss58_address + message).encode()).digest()

    def verify(self, message, signature):
        return signature == "0x" + self.sign(message).hex()


class StubChain:
    network = "test"
    chain_endpoint = transport.ENDPOINT

    def __init__(self):
        self.writes = []
        self.minimum = 1
        self.limit = 1.0
        self.permit = True
        self.shift = False
        self.reads = 0

    def metagraph(self, netuid, lite):
        self.reads += 1
        keys = [KEYS[2], "validator", KEYS[0], KEYS[1]]
        return NS(hotkeys=keys, validator_permit=[False, self.permit, False, False],
                  uids=[70, 2, 25 if self.shift and self.reads > 1 else 24, 6],
                  axons=[NS(hotkey=k, is_serving=True, ip="93.184.216.34", port=8091) for k in keys])

    def min_allowed_weights(self, netuid):
        return self.minimum

    def max_weight_limit(self, netuid):
        return self.limit

    def set_weights(self, **kwargs):
        self.writes.append(kwargs)
        return NS(success=True)

    def serve_axon(self, **kwargs):
        self.writes.append(kwargs)
        return NS(success=True)


BT = NS(Synapse=NS, Keypair=StubKey)
Vote = transport.protocol(BT)
WALLET = NS(hotkey=StubKey("validator"))


class StubClient:
    def __init__(self, fault=None):
        self.fault = fault
        self.concurrent = 0
        self.peak = 0

    async def forward(self, *, axons, synapse, timeout, deserialize, run_async):
        self.concurrent += 1
        self.peak = max(self.peak, self.concurrent)
        await asyncio.sleep(0)
        self.concurrent -= 1
        i = KEYS.index(axons.hotkey)
        if i == 0 and self.fault == "timeout":
            raise asyncio.TimeoutError
        wallet = NS(hotkey=StubKey(axons.hotkey))
        fn, blacklist = transport.handlers(Vote, wallet, scoring.SEATS[i], 17, {"validator"})
        synapse.dendrite = NS(hotkey="validator")
        if blacklist(synapse)[0]:
            raise ValueError("unexpected blacklist")
        response = await fn(synapse)
        response.axon = NS(hotkey=axons.hotkey)
        response.is_success = True
        if i == 0:
            if self.fault == "signature":
                response.proof = "0x" + "f"*128
            if self.fault == "challenge":
                response.query_text += " "
            if self.fault in ("batch", "omit"):
                raw = json.loads(response.answer_text)
                if self.fault == "batch":
                    raw["batch"] = "old"
                else:
                    raw["p"].pop()
                response.answer_text = scoring.encode(raw)
                msg = transport.message(response.query_text, response.answer_text)
                response.proof = "0x" + wallet.hotkey.sign(msg).hex()
        return response


def round_trip(chain, client=None, submit=False):
    return asyncio.run(transport.validate_round(
        BT, Vote, chain, WALLET, client or StubClient(), 17, KEYS, 731, 0, submit))


class TestAdapter(unittest.TestCase):
    def test_default_no_sdk(self):
        out = io.StringIO()
        with patch.dict(sys.modules, {"bittensor": None}), contextlib.redirect_stdout(out):
            adapter.main([])
        self.assertTrue(json.loads(out.getvalue())["localOnly"])
        for args in (["validator"], ["miner","--connect-test"], ["--submit-test"],
                     ["validator","--connect-test","--netuid","0","--miners",*KEYS]):
            with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()):
                adapter.options(args)

    def test_browser_reference(self):
        r = scoring.offline()
        self.assertEqual(r["task"]["scenes"], ["jog", "tempo", "rain"])
        self.assertEqual(r["task"]["batch"], "B731-A1B2C1")
        self.assertEqual(r["baseline"], .033154806)
        self.assertEqual([m["loss"] for m in r["models"]], [.032547119,.032973378,.034690177])
        self.assertTrue(all(m["loss"] == m["recheck"] for m in r["models"]))
        self.assertAlmostEqual(r["models"][0]["weight"], .7700867427434505)
        self.assertEqual(r["chosen"], "A1")
        self.assertEqual(scoring.offline(scene=1)["chosen"], "B2")

    def test_grid_and_meter(self):
        q = scoring.task(731)
        reply = dict(miner="M01", batch=q["batch"], version="v1", p=[0.2]*9)
        for x in [True, None, float("nan"), 2, -.1]:
            invalid = dict(reply, p=[x]+[.2]*8)
            self.assertEqual(scoring.accept(q, 1, "M01", invalid, 5).status, "invalid-grid")
        self.assertEqual(scoring.accept(q, 1, "M01", reply, 1001).status,"timeout")
        self.assertEqual(scoring.accept(q, 1, "M01", reply, 1, 6).status,"cost")

    def test_concurrent_dry_run(self):
        chain, client = StubChain(), StubClient()
        result = round_trip(chain,client)
        self.assertEqual(client.peak,3)
        self.assertEqual(result["state"],"ready")
        self.assertEqual([m["uid"] for m in result["models"]],[24,6,70])
        self.assertFalse(result["chainSubmitted"])
        self.assertFalse(chain.writes)
        for key in KEYS:
            self.assertNotIn(key,scoring.encode(result))

    def test_faults(self):
        for name,status in [("signature","signature"),("challenge","identity"),("batch","batch"),
                            ("omit","invalid-grid"),("timeout","timeout")]:
            result = round_trip(StubChain(), StubClient(name))
            self.assertEqual(result["models"][0]["status"],status)
            self.assertEqual(result["models"][1]["weight"],1)

    def test_submit_only_eligible_uids(self):
        chain = StubChain()
        result = round_trip(chain, submit=True)
        self.assertTrue(result["chainSubmitted"])
        self.assertEqual(len(chain.writes),1)
        self.assertEqual(chain.writes[0]["uids"],[24,6])
        self.assertAlmostEqual(sum(chain.writes[0]["weights"]),1)

    def test_forbidden_writes(self):
        for name,value in [("network","finney"), ("chain_endpoint","different")]:
            chain = StubChain()
            setattr(chain,name,value)
            with self.assertRaises(ValueError):
                round_trip(chain, submit=True)
            self.assertFalse(chain.writes)
        for name,value,reason in [("shift",True,"mapping-changed"),("permit",False,"no-permit"),
                                  ("minimum",3,"subnet-limits"),("limit",.5,"subnet-limits")]:
            chain = StubChain()
            setattr(chain,name,value)
            result = round_trip(chain, submit=True)
            self.assertEqual(result["submission"],reason)
            self.assertFalse(chain.writes)

    def test_conflict_and_baseline(self):
        chain = StubChain()
        with patch.object(scoring,"recheck",return_value=1.0):
            r = round_trip(chain, submit=True)
        self.assertEqual(r["state"],"frozen")
        self.assertFalse(chain.writes)
        base=scoring.fit(731)[0]
        r=scoring.score(731,0,[scoring.Answer(i,m,"accepted",(base,)*9)
                               for i,m in enumerate(scoring.SEATS)])
        self.assertEqual(r["state"],"baseline")
        self.assertIsNone(r["chosen"])

    def test_miner_grants_and_lifecycle(self):
        for publish in (True,False):
            chain = StubChain()
            x = NS(fast_server=NS(started=True, should_exit=False))
            def attach(**kwargs):
                x.blacklist = kwargs["blacklist_fn"]
            x.attach = attach
            x.start = lambda: setattr(x, "started", True)
            x.stop = lambda: setattr(x, "started", False)
            args=NS(netuid=17, seat="M01", validator="validator", interval=60,
                    external_ip="93.184.216.34",port=8091, advertise_test=publish)
            with patch.object(transport.time,"sleep",side_effect=KeyboardInterrupt), \
                    self.assertRaises(KeyboardInterrupt), contextlib.redirect_stdout(io.StringIO()):
                transport.run_miner(NS(Axon=lambda **kw:x),Vote,chain,NS(hotkey=StubKey(KEYS[0])),args)
            self.assertFalse(x.started)
            self.assertTrue(x.blacklist(NS(dendrite=NS(hotkey="other")))[0])
            self.assertEqual(bool(chain.writes),publish)

    def test_unbound_endpoint_cannot_be_published(self):
        self.assertFalse(transport.endpoint_ok(NS(ip="93.184.216.34", port=65535, is_serving=True)))
        chain = StubChain()
        axon = NS(fast_server=NS(started=False), attach=lambda **kw: None,
                  start=lambda: None, stop=lambda: None)
        args=NS(netuid=17,seat="M01",validator="validator",interval=60,
                external_ip="93.184.216.34",port=8091,advertise_test=True)
        with patch.object(transport.time,"monotonic",side_effect=[10,21]), self.assertRaises(RuntimeError):
            transport.run_miner(NS(Axon=lambda **kw:axon),Vote,chain,NS(hotkey=StubKey(KEYS[0])),args)
        self.assertFalse(chain.writes)


if __name__ == "__main__":
    unittest.main(verbosity=2)
