"""Offline normalization of a freshly downloaded, operator-reviewed legacy SDN XML file."""
import argparse
import datetime
import hashlib
import json
import pathlib
import re
import xml.etree.ElementTree as ET

CURRENCIES = {"XBT": "bitcoin", "ETH": "ethereum", "LTC": "litecoin", "XRP": "xrp"}

def build(raw, retrieved_at):
    if len(raw) > 64 * 1024 * 1024 or b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
        raise ValueError("Unsupported XML input")
    root = ET.fromstring(raw)
    if root.tag.rsplit("}", 1)[-1] != "sdnList":
        raise ValueError("Expected legacy SDN XML root")
    for element in root.iter():
        element.tag = element.tag.rsplit("}", 1)[-1]
    entries = root.findall("sdnEntry")
    if not entries:
        raise ValueError("No SDN entries")
    records = []
    for entry in entries:
        uid = (entry.findtext("uid") or "").strip()
        for identifier in entry.findall("idList/id"):
            id_type = (identifier.findtext("idType") or "").strip()
            match = re.fullmatch(r"Digital Currency Address\s*-\s*([A-Z0-9]+)", id_type)
            if not match or match.group(1) not in CURRENCIES:
                continue
            currency = match.group(1)
            address = (identifier.findtext("idNumber") or "").strip()
            if not re.fullmatch(r"[0-9]{1,20}", uid) or not re.fullmatch(r"[A-Za-z0-9]{1,200}", address):
                raise ValueError("Malformed supported-currency identifier; review source")
            records.append({"network": CURRENCIES[currency], "currency": currency, "address": address, "uid": uid})
    if not records or len(records) > 20000:
        raise ValueError("Unexpected number of supported identifiers")
    return {"version": 1, "source": "ofac-sdn-legacy-xml", "sourceSha256": hashlib.sha256(raw).hexdigest(),
            "retrievedAt": retrieved_at, "records": records}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("xml", type=pathlib.Path)
    parser.add_argument("--retrieved-at", required=True, help="Actual official download UTC timestamp, ISO 8601")
    args = parser.parse_args()
    parsed = datetime.datetime.fromisoformat(args.retrieved_at.replace("Z", "+00:00"))
    if parsed.tzinfo is None or parsed > datetime.datetime.now(datetime.timezone.utc):
        raise ValueError("Invalid retrieval timestamp")
    if args.xml.stat().st_size > 64 * 1024 * 1024:
        raise ValueError("Input exceeds limit")
    print(json.dumps(build(args.xml.read_bytes(), parsed.isoformat()), separators=(",", ":")))
