"""API de los grupos: jugadores, equipos y partidas."""
import base64
import json
import os
import re
import time
from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

t = boto3.resource("dynamodb").Table(os.environ["TABLA"])
JUEGOS = {"mix", "duelo", "trivial", "dibuja", "parejas", "tabu", "pie", "bomba", "impostor"}


def out(c, b):
    return {"statusCode": c, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps(b, ensure_ascii=False, default=lambda x: int(x) if isinstance(x, Decimal) else str(x))}


def nombre(s):
    s = re.sub(r"[^\w .'\-]", "", str(s)).strip()[:16]
    if not s:
        raise ValueError("nombre")
    return s


def ent(x):
    x = int(x)
    if not 0 <= x <= 999:
        raise ValueError("numero")
    return x


def lee(g):
    its, k = [], {}
    while True:
        r = t.query(KeyConditionExpression=Key("g").eq(g), ConsistentRead=True, **k)
        its += r["Items"]
        if "LastEvaluatedKey" not in r:
            return its
        k = {"ExclusiveStartKey": r["LastEvaluatedKey"]}


def handler(e, _):
    m = re.fullmatch(r"/g/([A-HJ-NP-Z2-9]{6})", e.get("rawPath", ""))
    if not m:
        return out(404, {"error": "no existe"})
    g, met, its = m[1], e["requestContext"]["http"]["method"], lee(m[1])
    existe = any(i["s"] == "G" for i in its)
    if met == "GET":
        if not existe:
            return out(404, {"error": "no existe"})
        return out(200, {"jugadores": [i["n"] for i in its if i["s"][0] == "J"],
                         "eq": {i["n"]: i.get("e", 0) for i in its if i["s"][0] == "J"},
                         "partidas": [{"id": i["s"][2:], "t": i["t"], **json.loads(i["d"])} for i in its if i["s"][0] == "P"]})
    if met != "POST":
        return out(405, {"error": "metodo"})
    try:
        cu = e.get("body") or ""
        if e.get("isBase64Encoded"):
            cu = base64.b64decode(cu).decode()
        if len(cu) > 4000:
            raise ValueError("tamano")
        b = json.loads(cu)
        ti = b["tipo"]
        if ti == "grupo":
            it = {"s": "G"}
        elif not existe:
            return out(404, {"error": "no existe"})
        elif ti == "quitar":
            t.delete_item(Key={"g": g, "s": "J#" + nombre(b["nombre"]).lower()})
            return out(200, {"ok": 1})
        elif len(its) > 600:
            return out(429, {"error": "lleno"})
        elif ti == "jugador":
            n = nombre(b["nombre"])
            if sum(i["s"][0] == "J" for i in its) >= 40:
                raise ValueError("demasiados")
            it = {"s": "J#" + n.lower(), "n": n, "e": ent(b.get("e", 0))}
        elif ti == "partida":
            if b["juego"] not in JUEGOS or not re.fullmatch(r"[a-z0-9]{8,20}", b["id"]):
                raise ValueError("partida")
            eq = [{"n": nombre(q["n"]), "j": [nombre(x) for x in q["j"][:20]], "p": ent(q["p"])} for q in b["equipos"][:20]]
            if not eq:
                raise ValueError("equipos")
            cat = {nombre(k): [ent(v[0]), ent(v[1])] for k, v in list(b.get("cat", {}).items())[:20]}
            it = {"s": "P#" + b["id"], "t": int(time.time()),
                  "d": json.dumps({"juego": b["juego"], "equipos": eq, "cat": cat}, ensure_ascii=False)}
        else:
            raise ValueError("tipo")
    except (ValueError, KeyError, TypeError, IndexError, AttributeError):
        return out(400, {"error": "datos"})
    try:
        t.put_item(Item={"g": g, "fin": int(time.time()) + 90 * 86400, **it},
                   **({} if ti == "jugador" else {"ConditionExpression": "attribute_not_exists(s)"}))
    except ClientError as x:
        if x.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        if ti == "grupo":
            return out(409, {"error": "ya existe"})
    return out(200, {"ok": 1})
