"""Local credit estimates. Reserve before I/O, including ambiguous provider failures."""
import asyncio
import hashlib
import os
import sqlite3
from collections import OrderedDict
from contextlib import closing
from contextvars import ContextVar
from datetime import datetime, timezone
from time import monotonic

from fastapi import HTTPException

actor = ContextVar("sarvam_actor", default=0)
cache = OrderedDict()
locks = [asyncio.Lock() for _ in range(32)]


def live():
    if os.getenv("SARVAM_DISABLED") == "1":
        raise HTTPException(503, "AI tools paused.")
    return os.getenv("SARVAM_MODE") == "live" and bool(os.getenv("SARVAM_API_KEY"))


def ledger(product=None, estimate=0, state="reserved", row=None, admin=False):
    day = datetime.now(timezone.utc).date().isoformat()
    daily = float(os.getenv("SARVAM_DAILY_LIMIT", "25"))
    personal = float(os.getenv("SARVAM_USER_LIMIT", "10"))
    total = float(os.getenv("SARVAM_TOTAL_LIMIT", "700"))
    with closing(sqlite3.connect(os.getenv("SARVAM_LEDGER","sarvam.db"))) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS usage(day TEXT, uid INTEGER, product TEXT, cost REAL, state TEXT)")
        db.execute("BEGIN IMMEDIATE")
        if row:
            db.execute("UPDATE usage SET state=? WHERE rowid=?", (state,row))
            return
        spent, today, mine = db.execute("""SELECT sum(cost), sum(cost) FILTER(WHERE day=?),
            sum(cost) FILTER(WHERE day=? AND uid=?) FROM usage""",(day,day,actor.get())).fetchone()
        spent,today,mine = spent or 0,today or 0,mine or 0
        if product:
            if estimate and (today+estimate>daily or mine+estimate>personal or spent+estimate>total):
                raise HTTPException(429,"Estimated credit limit reached. Check usage before continuing.")
            return db.execute("INSERT INTO usage VALUES(?,?,?,?,?)",
                              (day,actor.get(),product,estimate,state)).lastrowid
        rows=db.execute("""SELECT product,state,count(*),round(sum(cost),4) FROM usage
            WHERE day=? AND (uid=? OR ?) GROUP BY product,state""",(day,actor.get(),admin)).fetchall()
        return dict(today=round(today if admin else mine,4), limit=daily if admin else personal,
                    remaining=round(total-spent,4) if admin else None, rows=rows)


async def metered(product, payload, cost, run, reusable=True):
    key=hashlib.sha256(repr((actor.get(),product,payload)).encode()).digest()
    async with locks[key[0]%len(locks)]:
        if reusable and key in cache and cache[key][0]>monotonic():
            ledger(product,state="cached")
            return cache[key][1]
        row=ledger(product,cost)
        try:
            result=await run()
        except BaseException:
            ledger(row=row,state="failed")
            raise
        ledger(row=row,state="ok")
        if reusable:
            cache[key]=(monotonic()+900,result)
            while len(cache)>64:
                cache.popitem(last=False)
        return result
