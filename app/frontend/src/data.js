export const ISPF_PANEL_SECTIONS = [
  {
    id: 'attr',
    title: ')ATTR — Attribute Bytes (3270 Colors & Fields)',
    explain: 'Defines single-character symbols used inside )BODY to control 3270 terminal field properties: TEXT vs INPUT, INTENS(HIGH/LOW), COLOR(WHITE/TURQ/RED), and CAPS(ON).',
    code: `)ATTR DEFAULT(%+_)
  % TYPE(TEXT)  INTENS(HIGH) COLOR(WHITE) SKIP(ON)
  + TYPE(TEXT)  INTENS(LOW)  COLOR(TURQ)  SKIP(ON)
  _ TYPE(INPUT) INTENS(HIGH) COLOR(RED)   CAPS(ON) JUST(LEFT)
  ! TYPE(OUTPUT) INTENS(LOW) COLOR(TURQ)  CAPS(OFF)`
  },
  {
    id: 'body',
    title: ')BODY — 80x24 Screen Layout & Menu Columns',
    explain: 'Exact 80-column visual blueprint sent over the 3270 Data Stream. White headings use "%", turquoise options and PF keys use "+", and the Option ===> input slot uses "_".',
    code: `)BODY EXPAND(\\\\)
%MAINFRAME TRANSACTION SYSTEM           +Date:!ZDATE   +User:!ZUSER   %
%------------------------------------------------------------------------------
%TRANSACTION PROCESSING      VALIDATION & CLEANING       RECONCILIATION
+ 1 - Browse Feed             7 - Submit Clean Job      13 - Submit Recon
+ 2 - Submit Sort             8 - Browse Cleaned        14 - Browse Matched
+ 3 - Browse Sorted           9 - Browse Rejected       15 - Browse Mismatch
+ 4 - Add Transaction        10 - Submit Validation     16 - Browse Intl
+                            11 - Browse Validated      17 - Browse Settl
%AUDIT & REPORTS             +12 - Browse Anomalies     18 - Browse Summary
+ 5 - Submit Audit           23 - Browse Acct Master
+ 6 - Browse Audit Report                              +19 - Submit Master Job
%                            SYSTEM INFO
+                            24 - System Info
+                            25 - View JCL Libs
%Option ===>_ZCMD                                                             +
%------------------------------------------------------------------------------
+  F1=HELP     F2=SPLIT    F3=END      F4=RETURN   F5=RFIND    F6=RCHANGE
+  F7=UP       F8=DOWN     F9=SWAP     F10=LEFT    F11=RIGHT   F12=RETRIEVE`
  },
  {
    id: 'init',
    title: ')INIT — Pre-Display Variable Setup',
    explain: 'Runs on the mainframe BEFORE the 3270 screen is transmitted. Sets cursor placement (.CURSOR = ZCMD), initializes system date/user variables (&ZDATE, &ZUSER), and clears ZCMD.',
    code: `)INIT
  .CURSOR = ZCMD
  &ZCMD = ' '
  &ZDATE = '26/12/10'
  &ZUSER = &ZSYSUID`
  },
  {
    id: 'proc',
    title: ')PROC — Input Validation & ZSEL Routing',
    explain: "Runs AFTER the user presses Enter or a PF key. Uses TRANS(TRUNC(&ZCMD,'.') ...) to map option numbers 1–25 to REXX scripts, ISPF Browse calls, or JCL SUBMIT commands.",
    code: `)PROC
  &ZSEL = TRANS( TRUNC(&ZCMD,'.')
    1,'PGM(ISRBRO) PARM(Z88098.MTS.RAW.FEED)'
    2,'CMD(%MTSSUB MTSSORT)'
    3,'PGM(ISRBRO) PARM(Z88098.MTS.SORTED.FEED)'
    4,'PANEL(MTSADD)'
    7,'CMD(%MTSSUB MTSCLEAN)'
   10,'CMD(%MTSSUB MTSVALID)'
   13,'CMD(%MTSSUB MTSRECON)'
   19,'CMD(%MTSSUB MTSMAST)'
   24,'PANEL(MTSINFO)'
   25,'PGM(ISRUDL) PARM(Z88098.MTS.JCLLIB)'
   ' ',' '
     *,'?' )
)END`
  }
];
