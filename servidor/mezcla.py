"""Mezcla en directo: un movil por equipo. Cada equipo guarda su documento y todos leen los de todos."""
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


def out(c, b):
    return {"statusCode": c, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps({"ahora": int(time.time() * 1000), **b}, ensure_ascii=False, default=int)}


def q(g):
    return t.query(KeyConditionExpression=Key("g").eq(g), ConsistentRead=True)["Items"]


def pon(it, cond, **v):
    try:
        t.put_item(Item={**it, "fin": int(time.time()) + 86400}, ConditionExpression=cond,
                   **({"ExpressionAttributeValues": {":" + a: b for a, b in v.items()}} if v else {}))
    except ClientError as x:
        if x.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise


def num(x, a, b):
    x = int(x)
    if not a <= x <= b:
        raise ValueError
    return x


def sala(m):
    return next(iter(q(m)), None)


def estado(m):
    s = sala(m)
    if not s:
        return out(200, {"s": None, "e": []})
    return out(200, {"s": {"id": s["id"], "t0": s.get("t0"), "plan": json.loads(s.get("plan", "null"))},
                     "e": [{"eq": i["eq"], "tel": i["tel"], "n": i["n"], "d": json.loads(i["d"])} for i in q(m + "#" + s["id"])]})


def handler(e, _):
    r = re.fullmatch(r"/m/([A-HJ-NP-Z2-9]{6})", e.get("rawPath", ""))
    if not r or not t.query(KeyConditionExpression=Key("g").eq(r[1]) & Key("s").eq("G"))["Items"]:
        return out(404, {"error": "no existe"})
    m = "M#" + r[1]
    if e["requestContext"]["http"]["method"] == "GET":
        return estado(m)
    try:
        c = e.get("body") or ""
        if e.get("isBase64Encoded"):
            c = base64.b64decode(c).decode()
        if len(c) > 30000:
            raise ValueError
        b = json.loads(c)
        s, ti, ya = sala(m), b["tipo"], int(time.time() * 1000)
        if ti == "entra":
            # Sala nueva si no hay, si se pide otra partida (viejo) o si la que hay tiene mas de una hora
            if not s or s["id"] == b.get("viejo") or ya > s["c"] + 3600000:
                pon({"g": m, "s": "S", "id": uuid.uuid4().hex[:12], "c": ya}, *(["id = :i"] if s else ["attribute_not_exists(s)"]),
                    **({"i": s["id"]} if s else {}))
                s = sala(m)
        elif not s or s["id"] != b["id"]:
            return estado(m)
        i = s["id"]
        if ti == "empieza":
            pon({**s, "t0": ya + 8000, "plan": json.dumps(b["plan"], ensure_ascii=False)}, "id = :i AND attribute_not_exists(t0)", i=i)
        elif ti == "corta":
            # Adelanta el reloj: solo si nadie lo ha movido desde el t0 que vio ese movil
            a = num(b["t0"], 0, 9 * 10**12)
            pon({**s, "t0": a - num(b["ms"], 1, 600000)}, "id = :i AND t0 = :t", i=i, t=a)
        elif ti == "suelta":
            t.delete_item(Key={"g": m + "#" + i, "s": str(num(b["eq"], 1, 4))})
        elif ti in ("entra", "doc"):
            n, d = num(b.get("n", 0), 0, 10**14), json.dumps(b.get("d", {}), ensure_ascii=False)
            pon({"g": m + "#" + i, "s": str(num(b["eq"], 1, 4)), "eq": int(b["eq"]), "tel": str(b["tel"])[:20], "n": n, "d": d},
                "attribute_not_exists(n)" + (" OR n < :n" if ti == "doc" else ""), **({"n": n} if ti == "doc" else {}))
        return estado(m)
    except (ValueError, KeyError, TypeError, IndexError, AttributeError):
        return out(400, {"error": "datos"})
