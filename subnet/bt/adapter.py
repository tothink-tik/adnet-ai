"""Entry point. An unqualified invocation runs the offline exercise only."""
import argparse
import asyncio
import ipaddress
import os
import sys

from scoring import SEATS, encode, offline, task
from transport import ENDPOINT, protocol, run_miner, test_only, validate_round


class Cli(argparse.ArgumentParser):
    def error(self, message):
        # Never echo an operator's CLI data to public logs.
        self.exit(2, "Invalid arguments. Use --help.\n")


def options(argv):
    parser = Cli(prog="adnet-bt", allow_abbrev=False)
    parser.add_argument("role", nargs="?", choices=["offline","miner","validator"], default="offline")
    parser.add_argument("--seed", type=int, default=731)
    parser.add_argument("--scene", type=int, choices=[0,1,2], default=0)
    parser.add_argument("--rounds", type=int, default=1)
    parser.add_argument("--interval", type=int, default=60)
    parser.add_argument("--netuid", type=int)
    parser.add_argument("--connect-test", action="store_true")
    parser.add_argument("--listen-test", action="store_true")
    parser.add_argument("--advertise-test", action="store_true")
    parser.add_argument("--submit-test", action="store_true")
    parser.add_argument("--seat", choices=SEATS)
    parser.add_argument("--external-ip")
    parser.add_argument("--port", type=int, default=8091)
    parser.add_argument("--validator", help="public SS58 of the allowed test validator")
    parser.add_argument("--miners", nargs=3, metavar=("M01","M02","M03"), help="three public SS58 addresses")
    args = parser.parse_args(argv)
    task(args.seed)
    if not 1 <= args.rounds <= 100 or args.seed + args.rounds > 1000000 or args.interval < 10:
        parser.error("rounds")
    if args.role == "offline":
        if args.connect_test or args.submit_test or args.advertise_test or args.listen_test or args.rounds != 1:
            parser.error("offline")
    else:
        if not args.connect_test or not args.netuid or not 1 <= args.netuid <= 65535:
            parser.error("explicit-testnet")
        if args.role == "miner":
            if (args.submit_test or not args.listen_test or not args.seat or not args.validator
                    or not args.external_ip or not 1024 < args.port < 65535 or args.rounds != 1):
                parser.error("miner")
            addr = ipaddress.IPv4Address(args.external_ip)
            if not addr.is_global or addr.is_multicast:
                parser.error("ip")
        elif (args.advertise_test or args.listen_test or not args.miners or len(set(args.miners)) != 3):
            parser.error("validator")
    return args


async def run_validator(bt, cls, chain, wallet, args):
    async with bt.Dendrite(wallet=wallet) as client:
        for i in range(args.rounds):
            if i:
                await asyncio.sleep(args.interval)
            result = await validate_round(bt, cls, chain, wallet, client, args.netuid,
                                          args.miners, args.seed + i, args.scene, args.submit_test)
            print(encode(result), flush=True)
            if result["state"] == "frozen" or (args.submit_test and not result["chainSubmitted"]):
                break


def main(argv):
    args = options(argv)
    if args.role == "offline":
        print(encode(offline(args.seed, args.scene)))
        return
    # No SDK import, IP discovery or wallet inspection until explicit operator opt-in.
    name = os.environ.get("ADNET_TEST_WALLET")
    key = os.environ.get("ADNET_TEST_HOTKEY")
    if not (name and key):
        raise ValueError("missing-test-wallet-selection")
    import bittensor as bt
    from bittensor.core.settings import NETWORK_MAP

    if bt.__version__ != "10.5.0" or NETWORK_MAP.get("test") != ENDPOINT:
        raise ValueError("sdk")
    cls = protocol(bt)
    with bt.Subtensor(network="test", fallback_endpoints=[], archive_endpoints=[]) as chain:
        test_only(chain, args.netuid)
        wallet = bt.Wallet(name=name, hotkey=key)
        if not chain.is_hotkey_registered(hotkey_ss58=wallet.hotkey.ss58_address, netuid=args.netuid):
            raise ValueError("unregistered")
        if args.role == "miner":
            run_miner(bt, cls, chain, wallet, args)
        else:
            asyncio.run(run_validator(bt, cls, chain, wallet, args))


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except KeyboardInterrupt:
        pass
    except ImportError:
        sys.exit("Testnet SDK or native dependencies unavailable. Offline mode requires only Python.")
    except Exception:
        sys.exit("Stopped. Check test-only flags, SDK version, membership, network and limits.")
