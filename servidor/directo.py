"""Duelo en directo: sala, preguntas y puntos. Cada movil calcula el turno con la hora del servidor."""
import base64
import json
import os
import re
import time
import uuid

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

t = boto3.resource("dynamodb").Table(os.environ["TABLA"])
PASO = 26


def out(c, b):
    return {"statusCode": c, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps({"ahora": int(time.time() * 1000), **b}, ensure_ascii=False, default=int)}


def q(g):
    return t.query(KeyConditionExpression=Key("g").eq(g), ConsistentRead=True)["Items"]


def pon(it, cond=None, **v):
    k = {"ConditionExpression": cond} if cond else {}
    if v:
        k["ExpressionAttributeValues"] = {":" + a: b for a, b in v.items()}
    try:
        t.put_item(Item={**it, "fin": int(time.time()) + 86400}, **k)
    except ClientError as x:
        if x.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise


def txt(s, m):
    s = str(s).strip()[:m]
    if not s:
        raise ValueError
    return s


def num(x, m):
    x = int(x)
    if not 0 <= x <= m:
        raise ValueError
    return x


def sala(v):
    return next(iter(q(v)), None)


def estado(v):
    s = sala(v)
    if not s:
        return out(200, {"s": None, "p": []})
    return out(200, {"s": {"id": s["id"], "t0": s.get("t0"), "q": json.loads(s.get("q", "[]"))},
                     "p": [{k: i[k] for k in ("n", "eq", "p", "ok", "i")} for i in q(v + "#" + s["id"])]})


def handler(e, _):
    m = re.fullmatch(r"/d/([A-HJ-NP-Z2-9]{6})", e.get("rawPath", ""))
    if not m or not t.query(KeyConditionExpression=Key("g").eq(m[1]) & Key("s").eq("G"))["Items"]:
        return out(404, {"error": "no existe"})
    v = "V#" + m[1]
    if e["requestContext"]["http"]["method"] == "GET":
        return estado(v)
    try:
        c = e.get("body") or ""
        if e.get("isBase64Encoded"):
            c = base64.b64decode(c).decode()
        if len(c) > 8000:
            raise ValueError
        b = json.loads(c)
        s, ti, ya = sala(v), b["tipo"], int(time.time() * 1000)
        if ti == "empieza":
            qs = [[txt(x, 200) for x in f[:6]] + [num(f[6], 3)] for f in b["q"][:15]]
            if qs and s and s["id"] == b["id"]:
                pon({**s, "t0": ya + 9000, "q": json.dumps(qs, ensure_ascii=False)}, "id = :i AND attribute_not_exists(t0)", i=s["id"])
            return estado(v)
        n, eq = txt(b["n"], 16), num(b["eq"], 4)
        if ti == "entra":
            if num(b.get("v", 0), 9) < 3:
                raise ValueError
            fin = s and (s["t0"] + (len(json.loads(s["q"])) * 40 + 90) * 1000 if "t0" in s else s["c"] + 3600000)
            if not s or s["id"] == b.get("viejo") or ya > fin:
                nueva = {"g": v, "s": "S", "id": uuid.uuid4().hex[:12], "c": ya}
                pon(nueva, "id = :i" if s else "attribute_not_exists(s)", **({"i": s["id"]} if s else {}))
                s = sala(v)
            i, p, ok = 0, 0, 0
        elif ti == "punto" and s and s["id"] == b["id"]:
            i, p, ok = num(b["i"], 15), num(b["p"], 15000), num(b["ok"], 99)
        else:
            return estado(v)
        d = v + "#" + s["id"]
        if len(q(d)) < 60:
            pon({"g": d, "s": n.lower(), "n": n, "eq": eq, "p": p, "ok": ok, "i": i, "v": num(b.get("v", 0), 9)}, "attribute_not_exists(i) OR i <= :i", i=i)
        # Si ya han respondido todos los que siguen jugando, la pregunta acaba ahora
        if ti == "punto" and i and s["q"][:5] != '[["Ta':
            fq, js = s["t0"] + ((i - 1) * PASO + 20) * 1000, q(d)
            if ya + 800 < fq and all(x.get("v") and (x["i"] >= i or x["i"] < i - 1) for x in js):
                pon({**s, "t0": s["t0"] - (fq - ya - 800)}, "id = :i AND t0 = :t", i=s["id"], t=s["t0"])
        return estado(v)
    except (ValueError, KeyError, TypeError, IndexError, AttributeError):
        return out(400, {"error": "datos"})
