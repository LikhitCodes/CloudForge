"""Mainframe Transaction System (MTS) in-memory batch engine (no database required)."""

from __future__ import annotations

import copy
import re
from datetime import datetime
from typing import Any

from seed_data import (
    ACCOUNT_MASTER,
    DATASET_META,
    EXTERNAL_CLEARING,
    INITIAL_RAW_FEED,
    JCL_MEMBERS,
    LPAR,
    PANEL_DATE,
    SYSPLEX,
    USER_ID,
)


def _pad(val: Any, length: int, align_right: bool = False) -> str:
    s = str(val if val is not None else "")
    if len(s) >= length:
        return s[:length]
    return s.rjust(length) if align_right else s.ljust(length)


def format_txn_line(r: dict[str, Any], extra: str = "") -> str:
    try:
        amt_str = f"{float(r['amount']):.2f}"
    except (ValueError, TypeError, KeyError):
        amt_str = str(r.get("amount", ""))
    base = (
        f"{_pad(r.get('acctNo', ''), 10)} "
        f"{_pad(r.get('date', ''), 10)} "
        f"{_pad(r.get('txnId', ''), 9)} "
        f"{_pad(r.get('time', ''), 8)} "
        f"{_pad(amt_str, 10, True)} "
        f"{_pad(r.get('currency', ''), 3)} "
        f"{_pad(r.get('type', ''), 5)} "
        f"{_pad(r.get('country', ''), 2)} "
        f"{_pad(r.get('merchant', ''), 24)}"
    )
    return f"{base} | {extra}" if extra else base


def format_acct_line(a: dict[str, Any]) -> str:
    limit_str = f"{a['dailyLimit']:.2f}"
    return (
        f"{_pad(a['acctNo'], 10)} {_pad(a['holder'], 20)} {_pad(a['branch'], 5)} "
        f"{_pad(a['country'], 2)} {_pad(a['status'], 7)} {_pad(limit_str, 10, True)} "
        f"{_pad(a['riskTier'], 4)}"
    )


class MTSEngine:
    """Executes DFSORT, COBOL hygiene, VSAM validation, audit, and reconciliation in memory."""

    def __init__(self) -> None:
        self.datasets: dict[str, dict[str, Any]] = {}
        self.job_status: dict[str, dict[str, Any]] = {}
        self.spool_jobs: list[dict[str, Any]] = []
        self.job_counter = 4120
        self.last_max_cc = "0000"
        self.reset()

    def reset(self) -> None:
        self.job_counter = 4120
        self.last_max_cc = "0000"
        self.spool_jobs = []

        raw_records = copy.deepcopy(INITIAL_RAW_FEED)
        acct_records = copy.deepcopy(ACCOUNT_MASTER)

        self.datasets = {}
        for ds_key, meta in DATASET_META.items():
            if ds_key == "raw":
                records = raw_records
                lines = [format_txn_line(r) for r in records]
                stale = False
            elif ds_key == "acctMaster":
                records = acct_records
                lines = [format_acct_line(a) for a in records]
                stale = False
            elif ds_key == "auditReport":
                records = []
                lines = ["RUN OPTION 5 (SUBMIT AUDIT) OR OPTION 19 (MASTER JOB) TO GENERATE REPORT."]
                stale = True
            elif ds_key == "summary":
                records = []
                lines = ["RUN OPTION 13 (SUBMIT RECON) OR OPTION 19 (MASTER JOB) TO GENERATE SUMMARY."]
                stale = True
            else:
                records = []
                lines = []
                stale = True

            self.datasets[ds_key] = {**meta, "records": records, "lines": lines, "stale": stale}

        self.job_status = {
            "sort": {"id": "sort", "name": "MTSSORT", "option": 2, "status": "IDLE", "rc": None},
            "clean": {"id": "clean", "name": "MTSCLEAN", "option": 7, "status": "IDLE", "rc": None},
            "valid": {"id": "valid", "name": "MTSVALID", "option": 10, "status": "IDLE", "rc": None},
            "audit": {"id": "audit", "name": "MTSAUDIT", "option": 5, "status": "IDLE", "rc": None},
            "recon": {"id": "recon", "name": "MTSRECON", "option": 13, "status": "IDLE", "rc": None},
            "master": {"id": "master", "name": "MTSMAST", "option": 19, "status": "IDLE", "rc": None},
        }

    def get_full_snapshot(self) -> dict[str, Any]:
        return {
            "system": {
                "userId": USER_ID,
                "panelDate": PANEL_DATE,
                "lpar": LPAR,
                "sysplex": SYSPLEX,
                "lastMaxCC": self.last_max_cc,
                "storeMode": "IN-MEMORY",
            },
            "datasets": copy.deepcopy(self.datasets),
            "jobStatus": copy.deepcopy(self.job_status),
            "spoolJobs": copy.deepcopy(self.spool_jobs),
            "jclMembers": JCL_MEMBERS,
        }

    def add_transaction(self, txn: dict[str, Any]) -> dict[str, Any]:
        raw_ds = self.datasets["raw"]
        now_time = datetime.now().strftime("%H:%M:%S")

        record = {
            "txnId": str(txn.get("txnId") or f"TXN{900420 + len(raw_ds['records'])}").upper().strip(),
            "acctNo": str(txn.get("acctNo") or "").strip(),
            "date": str(txn.get("date") or "2026-12-10").strip(),
            "time": str(txn.get("time") or now_time).strip(),
            "amount": str(txn.get("amount") or "0.00").strip(),
            "currency": str(txn.get("currency") or "USD").upper().strip(),
            "type": str(txn.get("type") or "WIRE").upper().strip(),
            "country": str(txn.get("country") or "US").upper().strip(),
            "merchant": str(txn.get("merchant") or "MANUAL ISPF ENTRY").upper().strip(),
        }
        raw_ds["records"].append(record)
        raw_ds["lines"] = [format_txn_line(r) for r in raw_ds["records"]]
        raw_ds["stale"] = False

        for k in ["sorted", "cleaned", "rejected", "validated", "anomalies", "auditReport", "matched", "mismatch", "intl", "settl", "summary"]:
            self.datasets[k]["stale"] = True

        return {"record": record}

    def _set_dataset(self, ds_key: str, records: list[dict[str, Any]], lines: list[str]) -> None:
        self.datasets[ds_key]["records"] = records
        self.datasets[ds_key]["lines"] = lines
        self.datasets[ds_key]["stale"] = False

    def _exec_sort(self) -> dict[str, Any]:
        raw = self.datasets["raw"]["records"]
        sorted_recs = sorted(raw, key=lambda r: (r.get("date", ""), r.get("acctNo", ""), r.get("txnId", "")))
        self._set_dataset("sorted", sorted_recs, [format_txn_line(r) for r in sorted_recs])
        self.job_status["sort"] = {**self.job_status["sort"], "status": "DONE", "rc": "0000"}
        return {
            "rc": "0000",
            "summary": f"DFSORT SORTED {len(sorted_recs)} RECORDS FROM RAW.FEED -> SORTED.FEED",
            "logLines": [
                "ICE143I 0 BLOCKSET     SORT  TECHNIQUE SELECTED",
                f"ICE054I 0 RECORDS - IN: {len(raw)}, OUT: {len(sorted_recs)}",
                "IEF142I MTSSORT  STEP010 - STEP WAS EXECUTED - COND CODE 0000",
            ],
        }

    def _exec_clean(self) -> dict[str, Any]:
        sorted_ds = self.datasets["sorted"]
        source = sorted_ds["records"] if (sorted_ds["records"] and not sorted_ds["stale"]) else self.datasets["raw"]["records"]

        valid_ccy = {"USD", "EUR", "GBP", "INR", "JPY", "SGD"}
        seen_ids: set[str] = set()
        cleaned: list[dict[str, Any]] = []
        rejected: list[dict[str, Any]] = []

        for r in source:
            reason = None
            acct = str(r.get("acctNo", ""))
            try:
                amt = float(r.get("amount", "nan"))
            except (ValueError, TypeError):
                amt = -1.0

            if not re.fullmatch(r"\d{10}", acct):
                reason = "ERR-ACCT: INVALID 10-DIGIT ACCOUNT"
            elif amt <= 0:
                reason = "ERR-AMT : NON-POSITIVE OR BAD AMOUNT"
            elif r.get("currency") not in valid_ccy:
                reason = f"ERR-CURR: UNSUPPORTED CCY ({r.get('currency')})"
            elif r.get("txnId") in seen_ids:
                reason = f"ERR-DUP : DUPLICATE TXN-ID {r.get('txnId')}"

            if reason:
                rejected.append({**r, "reason": reason})
            else:
                seen_ids.add(r["txnId"])
                cleaned.append({**r})

        self._set_dataset("cleaned", cleaned, [format_txn_line(r) for r in cleaned])
        self._set_dataset("rejected", rejected, [format_txn_line(r, r["reason"]) for r in rejected])

        rc = "0004" if rejected else "0000"
        self.job_status["clean"] = {**self.job_status["clean"], "status": "DONE", "rc": rc}
        return {
            "rc": rc,
            "summary": f"MTSCLN01: {len(cleaned)} CLEANED, {len(rejected)} REJECTED (RC={rc})",
            "logLines": [
                f"MTSCLN01 INPUT RECORDS READ    : {_pad(len(source), 5, True)}",
                f"MTSCLN01 CLEANED WRITTEN       : {_pad(len(cleaned), 5, True)}",
                f"MTSCLN01 REJECTED WRITTEN      : {_pad(len(rejected), 5, True)}",
                f"IEF142I MTSCLEAN STEP020 - STEP WAS EXECUTED - COND CODE {rc}",
            ],
        }

    def _exec_validate(self) -> dict[str, Any]:
        source = self.datasets["cleaned"]["records"]
        acct_map = {a["acctNo"]: a for a in self.datasets["acctMaster"]["records"]}

        validated: list[dict[str, Any]] = []
        anomalies: list[dict[str, Any]] = []

        for r in source:
            acct = acct_map.get(r["acctNo"])
            amt = float(r["amount"])
            flag = None
            risk_score = 10

            if not acct:
                flag = "UNKNOWN-ACCT (NOT IN VSAM MASTER)"
                risk_score = 95
            elif acct["status"] != "ACTIVE":
                flag = f"ACCT-{acct['status']} ({acct['holder']})"
                risk_score = 98
            elif amt > 10000 or amt > acct["dailyLimit"]:
                flag = f"HIGH-VALUE > $10K / LIMIT ({acct['dailyLimit']})"
                risk_score = 82

            if flag:
                anomalies.append({**r, "flag": flag, "riskScore": risk_score, "holder": acct["holder"] if acct else "UNREGISTERED"})
            else:
                validated.append({**r, "holder": acct["holder"], "riskScore": risk_score})

        self._set_dataset("validated", validated, [format_txn_line(r, f"RISK={r['riskScore']}") for r in validated])
        self._set_dataset("anomalies", anomalies, [format_txn_line(r, f"RISK={r['riskScore']} {r['flag']}") for r in anomalies])

        rc = "0004" if anomalies else "0000"
        self.job_status["valid"] = {**self.job_status["valid"], "status": "DONE", "rc": rc}
        return {
            "rc": rc,
            "summary": f"MTSVAL02: {len(validated)} VALIDATED, {len(anomalies)} ANOMALIES FLAGGED",
            "logLines": [
                f"MTSVAL02 VSAM KSDS LOOKUPS     : {_pad(len(source), 5, True)}",
                f"MTSVAL02 VALIDATED APPROVED    : {_pad(len(validated), 5, True)}",
                f"MTSVAL02 ANOMALIES QUARANTINED : {_pad(len(anomalies), 5, True)}",
                f"IEF142I MTSVALID STEP030 - STEP WAS EXECUTED - COND CODE {rc}",
            ],
        }

    def _exec_audit(self) -> dict[str, Any]:
        raw = self.datasets["raw"]["records"]
        sorted_r = self.datasets["sorted"]["records"]
        cleaned = self.datasets["cleaned"]["records"]
        rejected = self.datasets["rejected"]["records"]
        validated = self.datasets["validated"]["records"]
        anomalies = self.datasets["anomalies"]["records"]

        def sum_amt(arr: list[dict[str, Any]]) -> float:
            total = 0.0
            for item in arr:
                try:
                    v = float(item.get("amount", 0))
                    if v > 0:
                        total += v
                except (ValueError, TypeError):
                    pass
            return total

        base_cnt = len(sorted_r) or len(raw)
        balanced = (len(cleaned) + len(rejected) == base_cnt) and (len(validated) + len(anomalies) == len(cleaned))
        val_total = sum_amt(validated)
        anom_total = sum_amt(anomalies)

        lines = [
            "1MAINFRAME TRANSACTION SYSTEM - BATCH AUDIT CONTROL REPORT       PAGE    1",
            f" RUN DATE: {PANEL_DATE}   USER: {USER_ID}   LPAR: {LPAR}   PGM: MTSAUD03",
            " ========================================================================",
            " STAGE                      DATASET                      RECORDS   STATUS",
            " ------------------------------------------------------------------------",
            f" 1. RAW INGESTION           Z88098.MTS.RAW.FEED          {_pad(len(raw), 7, True)}   OK",
            f" 2. DFSORT OUTPUT           Z88098.MTS.SORTED.FEED       {_pad(len(sorted_r), 7, True)}   {'OK' if sorted_r else 'PEND'}",
            f" 3. CLEANED TXNS            Z88098.MTS.CLEANED.TXN       {_pad(len(cleaned), 7, True)}   OK",
            f" 4. REJECTED TXNS           Z88098.MTS.REJECTED.TXN      {_pad(len(rejected), 7, True)}   AUDIT",
            f" 5. VALIDATED TXNS          Z88098.MTS.VALIDATED.TXN     {_pad(len(validated), 7, True)}   OK",
            f" 6. ANOMALY QUARANTINE      Z88098.MTS.ANOMALIES.TXN     {_pad(len(anomalies), 7, True)}   REVIEW",
            " ------------------------------------------------------------------------",
            f" CONTROL CHECK (CLEAN+REJ == SORTED) : {len(cleaned) + len(rejected)} == {base_cnt} -> {'BALANCED' if balanced else 'OUT-OF-BAL'}",
            f" CONTROL CHECK (VAL+ANOM  == CLEAN)  : {len(validated) + len(anomalies)} == {len(cleaned)} -> {'BALANCED' if balanced else 'OUT-OF-BAL'}",
            f" VALIDATED GROSS VOLUME (MIXED CCY)  : {val_total:.2f}",
            f" QUARANTINED ANOMALY VOLUME          : {anom_total:.2f}",
            " ========================================================================",
            f" *** AUDIT SIGN-OFF STATUS : {'0000 - CONTROLS BALANCED' if balanced else '0008 - RECONCILE PIPELINE'} ***",
        ]

        rec = [{"rawCnt": len(raw), "sortCnt": len(sorted_r), "cleanCnt": len(cleaned), "rejCnt": len(rejected), "valCnt": len(validated), "anomCnt": len(anomalies), "balanced": balanced}]
        self._set_dataset("auditReport", rec, lines)

        rc = "0000" if balanced else "0004"
        self.job_status["audit"] = {**self.job_status["audit"], "status": "DONE", "rc": rc}
        return {
            "rc": rc,
            "summary": "MTSAUD03 AUDIT REPORT WRITTEN TO Z88098.MTS.AUDIT.REPORT",
            "logLines": [
                f"MTSAUD03 CONTROL TOTALS CHECKED: {'BALANCED' if balanced else 'VARIANCE'}",
                f"IEF142I MTSAUDIT STEP040 - STEP WAS EXECUTED - COND CODE {rc}",
            ],
        }

    def _exec_recon(self) -> dict[str, Any]:
        source = self.datasets["validated"]["records"]
        matched: list[dict[str, Any]] = []
        mismatch: list[dict[str, Any]] = []
        intl: list[dict[str, Any]] = []
        settl_map: dict[str, dict[str, Any]] = {}

        for r in source:
            amt = float(r["amount"])
            ext = EXTERNAL_CLEARING.get(r["txnId"])

            if r["currency"] != "USD" or r["country"] != "US":
                intl.append({**r, "corridor": f"{r['country']}/{r['currency']}", "fxStatus": "SWIFT-SETTLED"})

            if not ext:
                mismatch.append({**r, "extAmount": "0.00", "variance": f"{-amt:.2f}", "bankRef": "MISSING-EXT", "reason": "NO EXTERNAL BANK ENTRY"})
            elif abs(ext["extAmount"] - amt) < 0.01 and ext["extCurr"] == r["currency"]:
                matched.append({**r, "extAmount": f"{ext['extAmount']:.2f}", "bankRef": ext["bankRef"], "settleFee": f"{ext['settleFee']:.2f}"})
            else:
                delta = ext["extAmount"] - amt
                mismatch.append({**r, "extAmount": f"{ext['extAmount']:.2f}", "variance": f"{delta:.2f}", "bankRef": ext["bankRef"], "reason": f"FEE/FX DELTA ({delta:.2f})"})

            key = f"{r['currency']}-{r['country']}"
            if key not in settl_map:
                settl_map[key] = {"corridor": key, "currency": r["currency"], "country": r["country"], "count": 0, "grossAmount": 0.0, "netSettled": 0.0}
            settl_map[key]["count"] += 1
            settl_map[key]["grossAmount"] += amt
            settl_map[key]["netSettled"] += ext["extAmount"] if ext else 0.0

        settl = [{**b, "grossAmount": f"{b['grossAmount']:.2f}", "netSettled": f"{b['netSettled']:.2f}"} for b in settl_map.values()]
        settl_lines = [
            f"{_pad(s['corridor'], 8)} CCY={_pad(s['currency'], 3)} TXNS={_pad(s['count'], 4, True)} GROSS={_pad(s['grossAmount'], 12, True)} NET={_pad(s['netSettled'], 12, True)}"
            for s in settl
        ]
        rate = f"{(len(matched) / len(source) * 100):.1f}" if source else "0.0"

        summary_lines = [
            "1MAINFRAME TRANSACTION SYSTEM - RECONCILIATION SUMMARY           PAGE    1",
            f" DATE: {PANEL_DATE}   USER: {USER_ID}   NOSTRO FEED: BANK.EXT.CLEARING.FEED",
            " ========================================================================",
            f" TOTAL VALIDATED INPUTS  : {_pad(len(source), 6, True)}",
            f" EXACT MATCHED (OPT 14)  : {_pad(len(matched), 6, True)}   (AUTO-CLEARED)",
            f" MISMATCH / BREAKS (15)  : {_pad(len(mismatch), 6, True)}   (INVESTIGATE)",
            f" INTL / FX CORRIDOR (16) : {_pad(len(intl), 6, True)}   (SWIFT/SEPA/UPI)",
            f" SETTLEMENT BATCHES (17) : {_pad(len(settl), 6, True)}   (NETTED BY CCY)",
            " ------------------------------------------------------------------------",
            " SETTLEMENT CORRIDORS:",
            *[f"  {l}" for l in settl_lines],
            " ========================================================================",
            f" RECONCILIATION RATE : {rate}%",
        ]

        self._set_dataset("matched", matched, [format_txn_line(r, f"REF={r['bankRef']} MATCHED") for r in matched])
        self._set_dataset("mismatch", mismatch, [format_txn_line(r, f"VAR={r['variance']} {r['reason']}") for r in mismatch])
        self._set_dataset("intl", intl, [format_txn_line(r, f"CORRIDOR={r['corridor']}") for r in intl])
        self._set_dataset("settl", settl, settl_lines)
        self._set_dataset("summary", [{"total": len(source), "matched": len(matched), "mismatch": len(mismatch), "intl": len(intl)}], summary_lines)

        rc = "0004" if mismatch else "0000"
        self.job_status["recon"] = {**self.job_status["recon"], "status": "DONE", "rc": rc}
        return {
            "rc": rc,
            "summary": f"MTSREC04: {len(matched)} MATCHED, {len(mismatch)} MISMATCH, {len(intl)} INTL",
            "logLines": [
                f"MTSREC04 MATCHED RECORDS       : {_pad(len(matched), 5, True)}",
                f"MTSREC04 MISMATCH BREAKS       : {_pad(len(mismatch), 5, True)}",
                f"MTSREC04 INTL FX ROUTED        : {_pad(len(intl), 5, True)}",
                f"MTSREC04 SETTLEMENT BATCHES    : {_pad(len(settl), 5, True)}",
                "IEF142I MTSRECON STEP050 - STEP WAS EXECUTED - COND CODE " + rc,
            ],
        }

    def _record_spool(self, job_name: str, option_num: int, rc: str, log_lines: list[str]) -> dict[str, Any]:
        self.job_counter += 1
        job_id = f"JOB0{self.job_counter}"
        ts = datetime.now().strftime("%H:%M:%S")
        full_log = "\n".join([
            f"1                       J E S 2  J O B  L O G  --  S Y S T E M  {LPAR}",
            f" {ts} {job_id} ---- {PANEL_DATE} ----",
            f" {ts} {job_id}  IRR010I  USERID {USER_ID} IS ASSIGNED TO THIS JOB.",
            f" {ts} {job_id}  $HASP373 {job_name} STARTED - INIT 2 - CLASS A - SYS {LPAR}",
            *[f" {ts} {job_id}  {l}" for l in log_lines],
            f" {ts} {job_id}  $HASP395 {job_name} ENDED - RC={rc}",
        ])
        entry = {
            "jobId": job_id,
            "jobName": job_name,
            "optionNum": option_num,
            "owner": USER_ID,
            "status": "OUTPUT",
            "rc": rc,
            "time": ts,
            "log": full_log,
        }
        self.spool_jobs.insert(0, entry)
        self.spool_jobs = self.spool_jobs[:50]
        self.last_max_cc = rc
        return entry

    def submit_job(self, option_num: int) -> dict[str, Any]:
        job_map = {2: "sort", 7: "clean", 10: "valid", 5: "audit", 13: "recon"}

        if option_num == 19:
            combined_logs: list[str] = []
            step_results: list[dict[str, Any]] = []
            max_rc = "0000"
            for step_opt, fn in [
                (2, self._exec_sort),
                (7, self._exec_clean),
                (10, self._exec_validate),
                (5, self._exec_audit),
                (13, self._exec_recon),
            ]:
                res = fn()
                if int(res["rc"]) > int(max_rc):
                    max_rc = res["rc"]
                combined_logs.extend(res["logLines"])
                step_results.append({"option": step_opt, "key": job_map[step_opt], **res})

            self.job_status["master"] = {**self.job_status["master"], "status": "DONE", "rc": max_rc}
            spool_entry = self._record_spool("MTSMAST", 19, max_rc, combined_logs)
            return {"rc": max_rc, "steps": step_results, "spoolEntry": spool_entry}

        if option_num not in job_map:
            raise ValueError(f"Unsupported job option: {option_num}")

        job_key = job_map[option_num]
        if job_key == "valid" and not self.datasets["cleaned"]["records"]:
            raise ValueError("CLEANED.TXN IS EMPTY. RUN OPT 7 (CLEAN) OR OPT 19 (MASTER) FIRST.")
        if job_key == "recon" and not self.datasets["validated"]["records"]:
            raise ValueError("VALIDATED.TXN IS EMPTY. RUN OPT 10 (VALIDATION) OR OPT 19 FIRST.")

        runners = {
            "sort": self._exec_sort,
            "clean": self._exec_clean,
            "valid": self._exec_validate,
            "audit": self._exec_audit,
            "recon": self._exec_recon,
        }
        res = runners[job_key]()
        job_name = self.job_status[job_key]["name"]
        spool_entry = self._record_spool(job_name, option_num, res["rc"], res["logLines"])
        return {"rc": res["rc"], "result": res, "spoolEntry": spool_entry}
