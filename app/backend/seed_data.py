"""Seed data, JCL members, external clearing feed, and ISPF panel metadata."""

USER_ID = "Z88098"
PANEL_DATE = "26/12/10"
LPAR = "ZOS31"
SYSPLEX = "PLEX01"

ACCOUNT_MASTER = [
    {"acctNo": "1000458210", "holder": "AARAV MEHTA", "branch": "MUM01", "country": "IN", "status": "ACTIVE", "dailyLimit": 25000.00, "riskTier": "LOW"},
    {"acctNo": "1000458299", "holder": "PRIYA SHARMA", "branch": "BLR04", "country": "IN", "status": "ACTIVE", "dailyLimit": 15000.00, "riskTier": "LOW"},
    {"acctNo": "1000772104", "holder": "ELENA ROSTOVA", "branch": "LON02", "country": "GB", "status": "ACTIVE", "dailyLimit": 50000.00, "riskTier": "MED"},
    {"acctNo": "1000881200", "holder": "MARCUS VANCE", "branch": "NYC01", "country": "US", "status": "ACTIVE", "dailyLimit": 30000.00, "riskTier": "LOW"},
    {"acctNo": "1000904411", "holder": "KENJI TAKAHASHI", "branch": "TYO03", "country": "JP", "status": "ACTIVE", "dailyLimit": 40000.00, "riskTier": "LOW"},
    {"acctNo": "1000993312", "holder": "HANS MULLER", "branch": "FRA01", "country": "DE", "status": "FROZEN", "dailyLimit": 10000.00, "riskTier": "HIGH"},
    {"acctNo": "1000665501", "holder": "SOFIA ALVAREZ", "branch": "NYC02", "country": "US", "status": "ACTIVE", "dailyLimit": 12000.00, "riskTier": "LOW"},
    {"acctNo": "1000512288", "holder": "LIAM OCONNOR", "branch": "DUB01", "country": "IE", "status": "CLOSED", "dailyLimit": 0.00, "riskTier": "HIGH"},
    {"acctNo": "1000334490", "holder": "CHLOE DUBOIS", "branch": "PAR02", "country": "FR", "status": "ACTIVE", "dailyLimit": 20000.00, "riskTier": "LOW"},
    {"acctNo": "1000221177", "holder": "RASHID AL-MANSOOR", "branch": "DXB01", "country": "AE", "status": "ACTIVE", "dailyLimit": 75000.00, "riskTier": "MED"},
]

INITIAL_RAW_FEED = [
    {"txnId": "TXN900412", "acctNo": "1000881200", "date": "2026-12-10", "time": "09:14:22", "amount": "1250.00", "currency": "USD", "type": "WIRE", "country": "US", "merchant": "STRIPE CLEARING NYC"},
    {"txnId": "TXN900401", "acctNo": "1000458210", "date": "2026-12-10", "time": "08:02:11", "amount": "420.50", "currency": "INR", "type": "UPI", "country": "IN", "merchant": "RELIANCE RETAIL MUM"},
    {"txnId": "TXN900405", "acctNo": "1000772104", "date": "2026-12-10", "time": "08:41:09", "amount": "3400.00", "currency": "GBP", "type": "SWIFT", "country": "GB", "merchant": "BARCLAYS SETTLE LON"},
    {"txnId": "TXN900402", "acctNo": "1000993312", "date": "2026-12-10", "time": "08:15:30", "amount": "890.00", "currency": "EUR", "type": "SEPA", "country": "DE", "merchant": "SIEMENS AG MUNICH"},
    {"txnId": "TXN900408", "acctNo": "1000458299", "date": "2026-12-10", "time": "08:55:44", "amount": "-150.00", "currency": "USD", "type": "POS", "country": "IN", "merchant": "INVALID NEGATIVE TEST"},
    {"txnId": "TXN900410", "acctNo": "1000665501", "date": "2026-12-10", "time": "09:05:18", "amount": "18500.00", "currency": "USD", "type": "WIRE", "country": "US", "merchant": "OFFSHORE ESCROW WIRE"},
    {"txnId": "TXN900403", "acctNo": "1000904411", "date": "2026-12-10", "time": "08:22:04", "amount": "2100.00", "currency": "JPY", "type": "SWIFT", "country": "JP", "merchant": "MITSUBISHI CORP TYO"},
    {"txnId": "TXN900404", "acctNo": "999999", "date": "2026-12-10", "time": "08:30:00", "amount": "540.00", "currency": "USD", "type": "ACH", "country": "US", "merchant": "BAD ACCT LENGTH"},
    {"txnId": "TXN900406", "acctNo": "1000334490", "date": "2026-12-10", "time": "08:47:19", "amount": "980.25", "currency": "EUR", "type": "SEPA", "country": "FR", "merchant": "BNP PARIBAS SETTLE"},
    {"txnId": "TXN900411", "acctNo": "1000881200", "date": "2026-12-10", "time": "09:10:01", "amount": "615.00", "currency": "USD", "type": "ACH", "country": "US", "merchant": "AWS CLOUD BILLING"},
    {"txnId": "TXN900407", "acctNo": "1000512288", "date": "2026-12-10", "time": "08:50:12", "amount": "2200.00", "currency": "EUR", "type": "SEPA", "country": "IE", "merchant": "CLOSED ACCT ATTEMPT"},
    {"txnId": "TXN900409", "acctNo": "1000221177", "date": "2026-12-10", "time": "09:01:33", "amount": "4750.00", "currency": "USD", "type": "WIRE", "country": "AE", "merchant": "EMIRATES TREASURY"},
    {"txnId": "TXN900412", "acctNo": "1000881200", "date": "2026-12-10", "time": "09:14:22", "amount": "1250.00", "currency": "USD", "type": "WIRE", "country": "US", "merchant": "DUPLICATE FEED PACKET"},
    {"txnId": "TXN900413", "acctNo": "1000458299", "date": "2026-12-10", "time": "09:19:45", "amount": "790.00", "currency": "XYZ", "type": "POS", "country": "IN", "merchant": "UNKNOWN CURRENCY CODE"},
    {"txnId": "TXN900414", "acctNo": "1000665501", "date": "2026-12-10", "time": "09:24:10", "amount": "310.75", "currency": "USD", "type": "POS", "country": "US", "merchant": "APPLE STORE FIFTH AVE"},
    {"txnId": "TXN900415", "acctNo": "1000458210", "date": "2026-12-10", "time": "09:29:51", "amount": "1920.00", "currency": "USD", "type": "WIRE", "country": "GB", "merchant": "CROSS BORDER SETTLE"},
    {"txnId": "TXN900416", "acctNo": "1000889999", "date": "2026-12-10", "time": "09:33:14", "amount": "820.00", "currency": "USD", "type": "ACH", "country": "US", "merchant": "UNREGISTERED ACCOUNT"},
    {"txnId": "TXN900417", "acctNo": "1000334490", "date": "2026-12-10", "time": "09:40:05", "amount": "1450.00", "currency": "USD", "type": "WIRE", "country": "FR", "merchant": "LVMH PARIS CLEARING"},
]

EXTERNAL_CLEARING = {
    "TXN900401": {"extAmount": 420.50, "extCurr": "INR", "bankRef": "NPCI-882104", "settleFee": 0.00},
    "TXN900403": {"extAmount": 2100.00, "extCurr": "JPY", "bankRef": "BOJ-441092", "settleFee": 12.50},
    "TXN900405": {"extAmount": 3400.00, "extCurr": "GBP", "bankRef": "CHAPS-7731", "settleFee": 8.00},
    "TXN900406": {"extAmount": 980.25, "extCurr": "EUR", "bankRef": "TARGET2-991", "settleFee": 2.25},
    "TXN900409": {"extAmount": 4725.00, "extCurr": "USD", "bankRef": "SWFT-DXB-19", "settleFee": 25.00},
    "TXN900411": {"extAmount": 615.00, "extCurr": "USD", "bankRef": "NACHA-55012", "settleFee": 0.00},
    "TXN900412": {"extAmount": 1250.00, "extCurr": "USD", "bankRef": "FEDW-110293", "settleFee": 0.00},
    "TXN900414": {"extAmount": 310.75, "extCurr": "USD", "bankRef": "VISA-902114", "settleFee": 0.00},
    "TXN900415": {"extAmount": 1905.00, "extCurr": "USD", "bankRef": "SWFT-LON-88", "settleFee": 15.00},
    "TXN900417": {"extAmount": 1450.00, "acctNo": "1000334490", "extCurr": "USD", "bankRef": "FEDW-339120", "settleFee": 0.00},
}

JCL_MEMBERS = {
    "MTSSORT": """//MTSSORT  JOB (ACCT01),'SORT RAW TXN FEED',CLASS=A,
//             MSGCLASS=H,NOTIFY=&SYSUID,REGION=0M
//*----------------------------------------------------------------*
//* OPTION 2 : DFSORT RAW TRANSACTION FEED BY DATE, ACCT, TXN-ID   *
//*----------------------------------------------------------------*
//STEP010  EXEC PGM=SORT
//SYSOUT   DD SYSOUT=*
//SORTIN   DD DSN=Z88098.MTS.RAW.FEED,DISP=SHR
//SORTOUT  DD DSN=Z88098.MTS.SORTED.FEED,
//            DISP=(NEW,CATLG,DELETE),
//            SPACE=(TRK,(10,5),RLSE),
//            DCB=(RECFM=FB,LRECL=120,BLKSIZE=12000)
//SYSIN    DD *
  SORT FIELDS=(12,10,CH,A,1,10,CH,A,22,9,CH,A)
  OPTION EQUALS
/*""",
    "MTSCLEAN": """//MTSCLEAN JOB (ACCT01),'CLEAN & FILTER TXNS',CLASS=A,
//             MSGCLASS=H,NOTIFY=&SYSUID,REGION=0M
//*----------------------------------------------------------------*
//* OPTION 7 : COBOL DATA HYGIENE & DUPLICATE ELIMINATION          *
//*----------------------------------------------------------------*
//STEP020  EXEC PGM=MTSCLN01
//STEPLIB  DD DSN=Z88098.MTS.LOADLIB,DISP=SHR
//INFEED   DD DSN=Z88098.MTS.SORTED.FEED,DISP=SHR
//CLEANOUT DD DSN=Z88098.MTS.CLEANED.TXN,
//            DISP=(NEW,CATLG,DELETE),DCB=(RECFM=FB,LRECL=120)
//REJOUT   DD DSN=Z88098.MTS.REJECTED.TXN,
//            DISP=(NEW,CATLG,DELETE),DCB=(RECFM=FB,LRECL=140)
//SYSOUT   DD SYSOUT=*
//SYSIN    DD *
  CHECK-ACCT-LEN=10
  CHECK-AMT-POSITIVE=YES
  CHECK-CURR-LIST=USD,EUR,GBP,INR,JPY
  DEDUP-KEY=TXN-ID
/*""",
    "MTSVALID": """//MTSVALID JOB (ACCT01),'VALIDATE VSAM MASTER',CLASS=A,
//             MSGCLASS=H,NOTIFY=&SYSUID,REGION=0M
//*----------------------------------------------------------------*
//* OPTION 10 : VSAM KSDS ACCOUNT LOOKUP & ANOMALY SCORING         *
//*----------------------------------------------------------------*
//STEP030  EXEC PGM=MTSVAL02
//STEPLIB  DD DSN=Z88098.MTS.LOADLIB,DISP=SHR
//CLEANIN  DD DSN=Z88098.MTS.CLEANED.TXN,DISP=SHR
//ACCTMSTR DD DSN=Z88098.MTS.ACCT.MASTER,DISP=SHR
//VALIDOUT DD DSN=Z88098.MTS.VALIDATED.TXN,
//            DISP=(NEW,CATLG,DELETE),DCB=(RECFM=FB,LRECL=120)
//ANOMOUT  DD DSN=Z88098.MTS.ANOMALIES.TXN,
//            DISP=(NEW,CATLG,DELETE),DCB=(RECFM=FB,LRECL=150)
//SYSOUT   DD SYSOUT=*
//SYSIN    DD *
  HIGH-VALUE-THRESH=10000.00
  FLAG-FROZEN-CLOSED=YES
  CHECK-DAILY-LIMIT=YES
/*""",
    "MTSAUDIT": """//MTSAUDIT JOB (ACCT01),'BATCH AUDIT & CONTROL',CLASS=A,
//             MSGCLASS=H,NOTIFY=&SYSUID,REGION=0M
//*----------------------------------------------------------------*
//* OPTION 5 : GENERATE 80-COL AUDIT & HASH CONTROL REPORT         *
//*----------------------------------------------------------------*
//STEP040  EXEC PGM=MTSAUD03
//STEPLIB  DD DSN=Z88098.MTS.LOADLIB,DISP=SHR
//RAWFEED  DD DSN=Z88098.MTS.RAW.FEED,DISP=SHR
//SORTFEED DD DSN=Z88098.MTS.SORTED.FEED,DISP=SHR
//CLEANED  DD DSN=Z88098.MTS.CLEANED.TXN,DISP=SHR
//REJECTED DD DSN=Z88098.MTS.REJECTED.TXN,DISP=SHR
//VALIDATD DD DSN=Z88098.MTS.VALIDATED.TXN,DISP=SHR
//ANOMALY  DD DSN=Z88098.MTS.ANOMALIES.TXN,DISP=SHR
//AUDRPT   DD DSN=Z88098.MTS.AUDIT.REPORT,
//            DISP=(NEW,CATLG,DELETE),DCB=(RECFM=FB,LRECL=80)
//SYSOUT   DD SYSOUT=*""",
    "MTSRECON": """//MTSRECON JOB (ACCT01),'NOSTRO RECONCILIATION',CLASS=A,
//             MSGCLASS=H,NOTIFY=&SYSUID,REGION=0M
//*----------------------------------------------------------------*
//* OPTION 13 : RECONCILE VALIDATED TXNS VS EXTERNAL BANK FEED     *
//*----------------------------------------------------------------*
//STEP050  EXEC PGM=MTSREC04
//STEPLIB  DD DSN=Z88098.MTS.LOADLIB,DISP=SHR
//VALIDIN  DD DSN=Z88098.MTS.VALIDATED.TXN,DISP=SHR
//EXTBANK  DD DSN=BANK.EXT.CLEARING.FEED,DISP=SHR
//MATCHOUT DD DSN=Z88098.MTS.MATCHED.TXN,DISP=(NEW,CATLG)
//MISOUT   DD DSN=Z88098.MTS.MISMATCH.TXN,DISP=(NEW,CATLG)
//INTLOUT  DD DSN=Z88098.MTS.INTL.TXN,DISP=(NEW,CATLG)
//SETTLOUT DD DSN=Z88098.MTS.SETTL.TXN,DISP=(NEW,CATLG)
//SUMMRPT  DD DSN=Z88098.MTS.RECON.SUMMARY,DISP=(NEW,CATLG)
//SYSOUT   DD SYSOUT=*""",
    "MTSMAST": """//MTSMAST  JOB (ACCT01),'MASTER PIPELINE ORCH',CLASS=A,
//             MSGCLASS=H,NOTIFY=&SYSUID,REGION=0M
//*----------------------------------------------------------------*
//* OPTION 19 : END-TO-END 5-STEP MAINFRAME TRANSACTION PIPELINE   *
//*----------------------------------------------------------------*
//STEP010  EXEC PGM=SORT             /* SORT RAW FEED            */
//STEP020  EXEC PGM=MTSCLN01,COND=(4,LT) /* CLEAN & DEDUP        */
//STEP030  EXEC PGM=MTSVAL02,COND=(4,LT) /* VSAM ACCT VALIDATION */
//STEP040  EXEC PGM=MTSAUD03,COND=(4,LT) /* AUDIT CONTROL TOTALS */
//STEP050  EXEC PGM=MTSREC04,COND=(4,LT) /* RECON & SETTLEMENT   */
//* ALL DATASETS CATALOGED ON VOL=SER=MTS001""",
}

DATASET_META = {
    "raw": {"dsn": "Z88098.MTS.RAW.FEED", "option": 1, "dsorg": "PS", "recfm": "FB", "lrecl": 120, "tone": "info", "desc": "Incoming raw transaction feed (unsorted)"},
    "sorted": {"dsn": "Z88098.MTS.SORTED.FEED", "option": 3, "dsorg": "PS", "recfm": "FB", "lrecl": 120, "tone": "info", "desc": "Sorted by Date, Account No, and TXN ID (DFSORT)"},
    "cleaned": {"dsn": "Z88098.MTS.CLEANED.TXN", "option": 8, "dsorg": "PS", "recfm": "FB", "lrecl": 120, "tone": "ok", "desc": "Syntax-verified & deduplicated transactions"},
    "rejected": {"dsn": "Z88098.MTS.REJECTED.TXN", "option": 9, "dsorg": "PS", "recfm": "FB", "lrecl": 140, "tone": "err", "desc": "Rejected feed records with error reason codes"},
    "acctMaster": {"dsn": "Z88098.MTS.ACCT.MASTER", "option": 23, "dsorg": "VSAM KSDS", "recfm": "FB", "lrecl": 100, "tone": "info", "desc": "VSAM Key-Sequenced Account Master Reference"},
    "validated": {"dsn": "Z88098.MTS.VALIDATED.TXN", "option": 11, "dsorg": "PS", "recfm": "FB", "lrecl": 120, "tone": "ok", "desc": "Approved transactions cleared against Account Master"},
    "anomalies": {"dsn": "Z88098.MTS.ANOMALIES.TXN", "option": 12, "dsorg": "PS", "recfm": "FB", "lrecl": 150, "tone": "warn", "desc": "Flagged high-value, frozen/closed, or unknown-account txns"},
    "auditReport": {"dsn": "Z88098.MTS.AUDIT.REPORT", "option": 6, "dsorg": "PS", "recfm": "FBA", "lrecl": 80, "tone": "info", "desc": "80-column batch audit & financial control summary"},
    "matched": {"dsn": "Z88098.MTS.MATCHED.TXN", "option": 14, "dsorg": "PS", "recfm": "FB", "lrecl": 140, "tone": "ok", "desc": "Exact 1:1 reconciled matches with external bank feed"},
    "mismatch": {"dsn": "Z88098.MTS.MISMATCH.TXN", "option": 15, "dsorg": "PS", "recfm": "FB", "lrecl": 150, "tone": "err", "desc": "Amount/fee variance or missing external clearing entry"},
    "intl": {"dsn": "Z88098.MTS.INTL.TXN", "option": 16, "dsorg": "PS", "recfm": "FB", "lrecl": 140, "tone": "info", "desc": "Cross-border & non-USD foreign exchange transactions"},
    "settl": {"dsn": "Z88098.MTS.SETTL.TXN", "option": 17, "dsorg": "PS", "recfm": "FB", "lrecl": 120, "tone": "info", "desc": "Net currency settlement batches by corridor"},
    "summary": {"dsn": "Z88098.MTS.RECON.SUMMARY", "option": 18, "dsorg": "PS", "recfm": "FBA", "lrecl": 80, "tone": "info", "desc": "Executive reconciliation control & settlement totals"},
}
