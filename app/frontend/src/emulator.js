import { store } from './store.js';

const BROWSE_OPTION_MAP = {
  1: 'raw',
  3: 'sorted',
  6: 'auditReport',
  8: 'cleaned',
  9: 'rejected',
  11: 'validated',
  12: 'anomalies',
  14: 'matched',
  15: 'mismatch',
  16: 'intl',
  17: 'settl',
  18: 'summary',
  23: 'acctMaster'
};

const JOB_OPTION_MAP = {
  2: 'sort',
  5: 'audit',
  7: 'clean',
  10: 'valid',
  13: 'recon'
};

export class TN3270Emulator {
  constructor(screenEl, callbacks = {}) {
    this.el = screenEl;
    this.callbacks = callbacks;
    this.panel = 'MTSMAIN';
    this.historyStack = [];
    this.splitSession = 1;
    this.message = '';
    this.messageType = 'info';
    this.lastOption = '19';
    this.cmdIndex = -1;

    this.browseKey = 'raw';
    this.browseLine = 0;
    this.browseCol = 0;
    this.findTerm = '';
    this.selectedJclMember = null;

    this.render();
  }

  get snap() {
    return store.snapshot;
  }

  setMessage(msg, type = 'info') {
    this.message = msg;
    this.messageType = type;
    const banner = this.el.querySelector('#tn-msg-banner');
    if (banner) {
      banner.textContent = msg;
      banner.className = `tn-msg-banner ${type === 'err' ? 'is-error' : type === 'ok' ? 'is-ok' : ''}`;
    }
    const oia = document.getElementById('oia-status');
    if (oia && msg) oia.textContent = msg.slice(0, 58);
  }

  updatePanelLabels() {
    const lbl = document.getElementById('vista-session-label');
    const hdr = document.getElementById('hdr-panel');
    const suffix = this.splitSession === 2 ? ' [SPLIT 2]' : '';
    if (lbl) lbl.textContent = this.panel + suffix;
    if (hdr) hdr.textContent = this.panel;
  }

  getSpeedMs() {
    const sel = document.getElementById('sim-speed');
    return sel ? Number(sel.value) : 450;
  }

  async executeOption(rawInput) {
    if (!this.snap) {
      this.setMessage('BACKEND NOT CONNECTED YET. CHECK PYTHON API.', 'err');
      return;
    }
    const clean = String(rawInput || '').trim().toUpperCase();
    if (!clean) {
      this.setMessage('ENTER AN OPTION NUMBER (1-19, 23-25) OR PRESS PF1 FOR HELP.', 'info');
      return;
    }

    store.cmdHistory.unshift(clean);
    this.cmdIndex = -1;

    if (clean.startsWith('=')) {
      const target = clean.slice(1);
      if (target === 'X' || target === 'END') {
        this.panel = 'MTSMAIN';
        this.setMessage('RETURNED TO MAIN MENU.', 'info');
        this.render();
        return;
      }
      this.panel = 'MTSMAIN';
      await this.executeOption(target);
      return;
    }

    if (clean === 'HELP' || clean === '?') {
      this.openPanel('MTSHELP');
      return;
    }

    const optNum = Number(clean);
    if (!Number.isInteger(optNum)) {
      this.setMessage(`IKJ56500I INVALID OPTION "${clean}". ENTER 1-19 OR 23-25.`, 'err');
      return;
    }

    this.lastOption = String(optNum);

    if (BROWSE_OPTION_MAP[optNum]) {
      const dsKey = BROWSE_OPTION_MAP[optNum];
      this.browseKey = dsKey;
      this.browseLine = 0;
      this.browseCol = 0;
      this.findTerm = '';
      this.openPanel('ISRBROBA');
      this.callbacks.onInspectDataset?.(dsKey);
      return;
    }

    if (optNum === 4) {
      this.openPanel('MTSADD');
      return;
    }

    if (optNum === 24) {
      this.openPanel('MTSINFO');
      return;
    }

    if (optNum === 25) {
      this.selectedJclMember = null;
      this.openPanel('ISRUDLP');
      return;
    }

    if (JOB_OPTION_MAP[optNum] || optNum === 19) {
      if (store.isRunning) {
        this.setMessage('JES2 BUSY: A BATCH JOB IS CURRENTLY EXECUTING.', 'err');
        return;
      }
      const jobKey = optNum === 19 ? 'master' : JOB_OPTION_MAP[optNum];
      this.callbacks.onInspectJob?.(jobKey);
      const jobName = this.snap.jobStatus[jobKey].name;
      this.setMessage(`IKJ56250I JOB ${jobName} SUBMITTED TO JES2...`, 'info');

      try {
        const outcome = await store.submitJob(optNum, this.getSpeedMs());
        if (outcome) {
          const msg = optNum === 19
            ? `MTSMAST(${outcome.spoolEntry.jobId}) COMPLETE — MAXCC=${outcome.rc}. BROWSE OPTIONS 6, 8-18.`
            : `JOB ${outcome.spoolEntry.jobName}(${outcome.spoolEntry.jobId}) ENDED MAXCC=${outcome.rc} — ${outcome.result.summary}`;
          this.setMessage(msg, outcome.rc === '0000' ? 'ok' : 'info');
        }
      } catch (err) {
        this.setMessage(err.message, 'err');
      }
      return;
    }

    this.setMessage(`OPTION ${optNum} IS NOT DEFINED ON PANEL MTSMAIN.`, 'err');
  }

  openPanel(name) {
    if (this.panel !== name) this.historyStack.push(this.panel);
    this.panel = name;
    this.message = '';
    this.render();
  }

  handlePFKey(pf) {
    if (pf === 1) return this.openPanel('MTSHELP');
    if (pf === 2 || pf === 9) {
      this.splitSession = this.splitSession === 1 ? 2 : 1;
      this.updatePanelLabels();
      this.setMessage(`LOGICAL SCREEN ${this.splitSession} ACTIVE (${this.panel})`, 'info');
      return;
    }
    if (pf === 3) {
      if (this.panel === 'ISRUDLB') {
        this.panel = 'ISRUDLP';
        this.selectedJclMember = null;
        this.render();
        return;
      }
      this.panel = this.historyStack.pop() || 'MTSMAIN';
      this.message = '';
      this.render();
      return;
    }
    if (pf === 4) {
      this.historyStack = [];
      this.panel = 'MTSMAIN';
      this.message = '';
      this.render();
      return;
    }
    if (pf === 5 && this.panel === 'ISRBROBA' && this.findTerm) {
      return this.runBrowseFind(this.findTerm, true);
    }
    if (pf === 7 && this.panel === 'ISRBROBA') {
      this.browseLine = Math.max(0, this.browseLine - 10);
      return this.render();
    }
    if (pf === 8 && this.panel === 'ISRBROBA') {
      const ds = this.snap.datasets[this.browseKey];
      const maxStart = Math.max(0, ds.lines.length - 12);
      this.browseLine = Math.min(maxStart, this.browseLine + 10);
      return this.render();
    }
    if (pf === 10 && this.panel === 'ISRBROBA') {
      this.browseCol = Math.max(0, this.browseCol - 20);
      return this.render();
    }
    if (pf === 11 && this.panel === 'ISRBROBA') {
      this.browseCol = Math.min(80, this.browseCol + 20);
      return this.render();
    }
    if (pf === 12) {
      if (!store.cmdHistory.length) {
        return this.setMessage('NO PREVIOUS COMMANDS IN RETRIEVE BUFFER.', 'info');
      }
      this.cmdIndex = (this.cmdIndex + 1) % store.cmdHistory.length;
      const input = this.el.querySelector('#zcmd-input');
      if (input) {
        input.value = store.cmdHistory[this.cmdIndex];
        input.focus();
      }
      return;
    }
    this.setMessage(`PF${pf} PRESSED ON ${this.panel}.`, 'info');
  }

  runBrowseFind(term, next = false) {
    const ds = this.snap.datasets[this.browseKey];
    const upper = term.toUpperCase();
    this.findTerm = upper;
    const start = next ? this.browseLine + 1 : 0;
    let idx = ds.lines.findIndex((l, i) => i >= start && l.toUpperCase().includes(upper));
    if (idx === -1 && start > 0) idx = ds.lines.findIndex((l) => l.toUpperCase().includes(upper));
    if (idx >= 0) {
      this.browseLine = idx;
      this.render();
      this.setMessage(`CHARS '${upper}' FOUND AT LINE ${String(idx + 1).padStart(6, '0')}.`, 'ok');
    } else {
      this.setMessage(`CHARS '${upper}' NOT FOUND.`, 'err');
    }
  }

  renderPFFooter() {
    const keys = [
      ['F1=HELP', 1], ['F2=SPLIT', 2], ['F3=END', 3], ['F4=RETURN', 4], ['F5=RFIND', 5], ['F6=RCHANGE', 6],
      ['F7=UP', 7], ['F8=DOWN', 8], ['F9=SWAP', 9], ['F10=LEFT', 10], ['F11=RIGHT', 11], ['F12=RETRIEVE', 12]
    ];
    return `
      <div class="tn-pf-grid">
        ${keys.map(([label, num]) => `<button type="button" class="tn-pf-btn" data-pf="${num}">${label}</button>`).join('')}
      </div>
    `;
  }

  renderMainPanel() {
    const sys = this.snap?.system || { panelDate: '26/12/10', userId: 'Z88098' };
    const optBtn = (num, label) => `<button type="button" class="tn-opt-btn" data-opt="${num}">${String(num).padStart(2, ' ')} - ${label}</button>`;

    return `
      <div>
        <div class="tn-header-row">
          <span class="tn-white">MAINFRAME TRANSACTION SYSTEM</span>
          <span class="tn-cyan">Date: ${sys.panelDate}   User: ${sys.userId}</span>
        </div>
        <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
        <div class="tn-columns">
          <div class="tn-col">
            <div class="tn-section-title">TRANSACTION PROCESSING</div>
            ${optBtn(1, 'Browse Feed')}
            ${optBtn(2, 'Submit Sort')}
            ${optBtn(3, 'Browse Sorted')}
            ${optBtn(4, 'Add Transaction')}
            <div class="tn-row"></div>
            <div class="tn-section-title">AUDIT &amp; REPORTS</div>
            ${optBtn(5, 'Submit Audit')}
            ${optBtn(6, 'Browse Audit Report')}
          </div>
          <div class="tn-col">
            <div class="tn-section-title">VALIDATION &amp; CLEANING</div>
            ${optBtn(7, 'Submit Clean Job')}
            ${optBtn(8, 'Browse Cleaned')}
            ${optBtn(9, 'Browse Rejected')}
            ${optBtn(10, 'Submit Validation')}
            ${optBtn(11, 'Browse Validated')}
            ${optBtn(12, 'Browse Anomalies')}
            ${optBtn(23, 'Browse Acct Master')}
            <div class="tn-row"></div>
            <div class="tn-section-title">SYSTEM INFO</div>
            ${optBtn(24, 'System Info')}
            ${optBtn(25, 'View JCL Libs')}
          </div>
          <div class="tn-col">
            <div class="tn-section-title">RECONCILIATION</div>
            ${optBtn(13, 'Submit Recon')}
            ${optBtn(14, 'Browse Matched')}
            ${optBtn(15, 'Browse Mismatch')}
            ${optBtn(16, 'Browse Intl')}
            ${optBtn(17, 'Browse Settl')}
            ${optBtn(18, 'Browse Summary')}
            <div class="tn-row"></div>
            ${optBtn(19, 'Submit Master Job')}
          </div>
        </div>
      </div>
      <div>
        <div class="tn-prompt-line">
          <span class="tn-white">Option ===&gt;</span>
          <input id="zcmd-input" class="tn-input" type="text" value="${this.lastOption}" maxlength="20" autocomplete="off" spellcheck="false" />
        </div>
        <div id="tn-msg-banner" class="tn-msg-banner ${this.messageType === 'err' ? 'is-error' : this.messageType === 'ok' ? 'is-ok' : ''}">${this.message}</div>
        <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
        ${this.renderPFFooter()}
      </div>
    `;
  }

  renderBrowsePanel() {
    const ds = this.snap.datasets[this.browseKey];
    const pageSize = 14;
    const lines = ds.lines || [];
    const slice = lines.slice(this.browseLine, this.browseLine + pageSize);
    const colStart = String(this.browseCol + 1).padStart(3, '0');
    const colEnd = String(this.browseCol + 80).padStart(3, '0');
    const lineStr = String(this.browseLine).padStart(8, '0');
    const staleNote = ds.stale ? ' [STALE - RERUN JOB]' : '';
    const rulerFull = '----+----1----+----2----+----3----+----4----+----5----+----6----+----7----+----8----+----9----+----0----+----1----+----2';
    const rulerView = rulerFull.slice(this.browseCol, this.browseCol + 72);

    const renderedLines = slice.length
      ? slice.map((ln, idx) => {
          const absLine = String(this.browseLine + idx + 1).padStart(6, '0');
          const view = ln.slice(this.browseCol, this.browseCol + 72);
          let cls = 'tn-browse-line';
          if (this.browseKey === 'rejected' || this.browseKey === 'mismatch') cls += ' is-reject';
          else if (this.browseKey === 'anomalies') cls += ' is-anomaly';
          else if (this.browseKey === 'auditReport' || this.browseKey === 'summary') cls += ' is-header';
          if (this.findTerm && ln.toUpperCase().includes(this.findTerm)) cls += ' is-match';
          return `<div class="${cls}"><span class="tn-cyan">${absLine}</span> ${this.escapeHtml(view)}</div>`;
        }).join('')
      : '<div class="tn-row tn-yellow">  *** DATASET IS CURRENTLY EMPTY. RUN PIPELINE JOB OR OPT 19 ***</div>';

    return `
      <div>
        <div class="tn-header-row">
          <span class="tn-white">BROWSE   ${ds.dsn}${staleNote}</span>
          <span class="tn-cyan">Line ${lineStr} Col ${colStart} ${colEnd}</span>
        </div>
        <div class="tn-prompt-line">
          <span class="tn-white">Command ===&gt;</span>
          <input id="zcmd-input" class="tn-input" type="text" placeholder="FIND / TOP / BOT / =19" autocomplete="off" spellcheck="false" />
          <span class="tn-white" style="margin-left:auto">SCROLL ===&gt; <span class="tn-cyan">CSR</span></span>
        </div>
        <div id="tn-msg-banner" class="tn-msg-banner ${this.messageType === 'err' ? 'is-error' : this.messageType === 'ok' ? 'is-ok' : ''}">${this.message}</div>
      </div>
      <div class="tn-sub-body">
        <div class="tn-ruler">****** ${rulerView}</div>
        ${this.browseLine === 0 ? '<div class="tn-row tn-white">****** ***************************** Top of Data ******************************</div>' : ''}
        ${renderedLines}
        ${this.browseLine + pageSize >= lines.length ? '<div class="tn-row tn-white">****** **************************** Bottom of Data ****************************</div>' : ''}
      </div>
      <div>
        <div class="tn-row tn-cyan">RECORDS: ${lines.length} | DSORG: ${ds.dsorg} | RECFM: ${ds.recfm} | LRECL: ${ds.lrecl} | F3=RETURN</div>
        ${this.renderPFFooter()}
      </div>
    `;
  }

  renderAddPanel() {
    const nextId = `TXN${Math.floor(900420 + Math.random() * 500)}`;
    return `
      <div>
        <div class="tn-header-row">
          <span class="tn-white">MTSADD   ADD TRANSACTION TO RAW.FEED</span>
          <span class="tn-cyan">DSN: Z88098.MTS.RAW.FEED</span>
        </div>
        <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
      </div>
      <div class="tn-sub-body">
        <div class="tn-row tn-cyan">ENTER TRANSACTION FIELDS BELOW (OR USE QUICK PRESETS):</div>
        <form id="mts-add-form" class="tn-form-grid">
          <label class="tn-white">TXN ID       ===&gt;</label>
          <input class="tn-form-input" name="txnId" value="${nextId}" required />
          <label class="tn-white">ACCOUNT NO   ===&gt;</label>
          <input class="tn-form-input" name="acctNo" value="1000881200" required />
          <label class="tn-white">AMOUNT       ===&gt;</label>
          <input class="tn-form-input" name="amount" value="750.00" required />
          <label class="tn-white">CURRENCY     ===&gt;</label>
          <input class="tn-form-input" name="currency" value="USD" maxlength="3" required />
          <label class="tn-white">TXN TYPE     ===&gt;</label>
          <input class="tn-form-input" name="type" value="WIRE" maxlength="6" required />
          <label class="tn-white">COUNTRY CODE ===&gt;</label>
          <input class="tn-form-input" name="country" value="US" maxlength="2" required />
          <label class="tn-white">MERCHANT     ===&gt;</label>
          <input class="tn-form-input" name="merchant" value="NEW YORK CLEARING" required />
          <span></span>
          <div style="display:flex; gap:8px; margin-top:4px;">
            <button type="submit" class="tn-preset-btn" style="border-color: var(--tn-green); color: var(--tn-green);">[ COMMIT TO RAW.FEED ]</button>
            <button type="button" class="tn-preset-btn" id="btn-add-cancel">F3=CANCEL</button>
          </div>
        </form>
        <div class="tn-presets">
          <button type="button" class="tn-preset-btn" data-preset="valid">+ Valid USD Wire</button>
          <button type="button" class="tn-preset-btn" data-preset="bad-amt">+ Bad Negative Amt</button>
          <button type="button" class="tn-preset-btn" data-preset="frozen">+ Frozen Acct</button>
          <button type="button" class="tn-preset-btn" data-preset="highval">+ High Value $22K</button>
          <button type="button" class="tn-preset-btn" data-preset="intl">+ Intl EUR SWIFT</button>
        </div>
      </div>
      <div>
        <div id="tn-msg-banner" class="tn-msg-banner ${this.messageType === 'err' ? 'is-error' : this.messageType === 'ok' ? 'is-ok' : ''}">${this.message}</div>
        <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
        ${this.renderPFFooter()}
      </div>
    `;
  }

  renderInfoPanel() {
    const ds = this.snap.datasets;
    const sys = this.snap.system;
    return `
      <div>
        <div class="tn-header-row">
          <span class="tn-white">MTSINFO  z/OS + VITE + PYTHON SYSTEM INFO</span>
          <span class="tn-cyan">LPAR: ${sys.lpar}   STORE: ${sys.storeMode}</span>
        </div>
        <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
      </div>
      <div class="tn-sub-body">
        <div class="tn-row tn-cyan">TSO USERID     : <span class="tn-white">${sys.userId}</span>        LAST MAXCC   : <span class="tn-yellow">${sys.lastMaxCC}</span></div>
        <div class="tn-row tn-cyan">JES2 SUBSYSTEM : <span class="tn-green">ACTIVE</span>        JOBS IN SPOOL: <span class="tn-white">${(this.snap.spoolJobs || []).length}</span></div>
        <div class="tn-row"></div>
        <div class="tn-row tn-white">CATALOGED IN-MEMORY DATASETS (HLQ=Z88098.MTS):</div>
        <div class="tn-row tn-cyan">  RAW.FEED      : ${String(ds.raw.records.length).padStart(4)} recs | CLEANED.TXN   : ${String(ds.cleaned.records.length).padStart(4)} recs</div>
        <div class="tn-row tn-cyan">  SORTED.FEED   : ${String(ds.sorted.records.length).padStart(4)} recs | REJECTED.TXN  : ${String(ds.rejected.records.length).padStart(4)} recs</div>
        <div class="tn-row tn-cyan">  VALIDATED.TXN : ${String(ds.validated.records.length).padStart(4)} recs | ANOMALIES.TXN : ${String(ds.anomalies.records.length).padStart(4)} recs</div>
        <div class="tn-row tn-cyan">  MATCHED.TXN   : ${String(ds.matched.records.length).padStart(4)} recs | MISMATCH.TXN  : ${String(ds.mismatch.records.length).padStart(4)} recs</div>
        <div class="tn-row tn-cyan">  INTL.TXN      : ${String(ds.intl.records.length).padStart(4)} recs | ACCT.MASTER   : ${String(ds.acctMaster.records.length).padStart(4)} keys</div>
      </div>
      <div>
        <div id="tn-msg-banner" class="tn-msg-banner">PRESS F3=END OR F4=RETURN TO GO BACK TO MTSMAIN.</div>
        ${this.renderPFFooter()}
      </div>
    `;
  }

  renderJclListPanel() {
    const jclMembers = this.snap.jclMembers || {};
    const members = Object.keys(jclMembers);
    if (this.panel === 'ISRUDLB' && this.selectedJclMember) {
      const code = jclMembers[this.selectedJclMember];
      return `
        <div>
          <div class="tn-header-row">
            <span class="tn-white">BROWSE   Z88098.MTS.JCLLIB(${this.selectedJclMember})</span>
            <span class="tn-cyan">MEMBER VIEW</span>
          </div>
          <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
        </div>
        <div class="tn-sub-body">
          ${code.split('\n').map((l, i) => `<div class="tn-browse-line"><span class="tn-cyan">${String(i + 1).padStart(4, '0')}</span> ${this.escapeHtml(l)}</div>`).join('')}
        </div>
        <div>
          <div id="tn-msg-banner" class="tn-msg-banner">PRESS F3=END TO RETURN TO MEMBER LIST.</div>
          ${this.renderPFFooter()}
        </div>
      `;
    }

    return `
      <div>
        <div class="tn-header-row">
          <span class="tn-white">VIEW     Z88098.MTS.JCLLIB                             Row 00001 of 00006</span>
          <span class="tn-cyan">PDS/E LIBRARY</span>
        </div>
        <div class="tn-prompt-line">
          <span class="tn-white">Command ===&gt;</span>
          <input id="zcmd-input" class="tn-input" type="text" placeholder="S MTSSORT / =19" autocomplete="off" />
        </div>
      </div>
      <div class="tn-sub-body">
        <div class="tn-row tn-white">   Name     Prompt       Size   Created          Changed          ID</div>
        <div class="tn-row tn-white"> ------------------------------------------------------------------------</div>
        ${members.map((m) => `
          <button type="button" class="tn-opt-btn" data-jcl-member="${m}" style="display:block; width:100%">
            <span class="tn-red">_</span>  ${m.padEnd(9)} <span class="tn-white">BROWSE</span>     0024   2026/12/01   2026/12/10 09:00   Z88098
          </button>
        `).join('')}
      </div>
      <div>
        <div id="tn-msg-banner" class="tn-msg-banner">${this.message || 'CLICK ANY JCL MEMBER TO BROWSE ITS JCL SOURCE, OR F3=END.'}</div>
        ${this.renderPFFooter()}
      </div>
    `;
  }

  renderHelpPanel() {
    return `
      <div>
        <div class="tn-header-row">
          <span class="tn-white">TUTORIAL ---------------- MAINFRAME TRANSACTION SYSTEM ---------------- TUTORIAL</span>
          <span class="tn-cyan">ISPF HELP</span>
        </div>
        <div class="tn-row tn-white">------------------------------------------------------------------------------</div>
      </div>
      <div class="tn-sub-body">
        <div class="tn-row tn-cyan">HOW TO OPERATE THIS ISPF SIMULATION (VITE + PYTHON):</div>
        <div class="tn-row tn-white"> 1. Type any Option number (1-19, 23-25) and press Enter, or click an option.</div>
        <div class="tn-row tn-green"> 2. Datasets &amp; JES2 spool logs run in Python FastAPI memory (no database).</div>
        <div class="tn-row tn-yellow"> 3. FAST TRACK: Run Option 19 (Submit Master Job) to execute all 5 steps!</div>
        <div class="tn-row tn-cyan"> 4. PF KEYS: F3=END | F4=RETURN | F7/F8=UP/DOWN | F10/F11=LEFT/RIGHT | F12=RETRIEVE</div>
        <div class="tn-row tn-white"> 5. ISPF JUMP: Type "=19" or "=1" from Browse screens to jump directly.</div>
      </div>
      <div>
        <div id="tn-msg-banner" class="tn-msg-banner">PRESS F3=END TO EXIT TUTORIAL.</div>
        ${this.renderPFFooter()}
      </div>
    `;
  }

  escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  render() {
    this.updatePanelLabels();
    if (!this.snap) {
      this.el.innerHTML = `<div class="tn-row tn-yellow">CONNECTING TO PYTHON BACKEND (/api/state)...</div>`;
      return;
    }

    if (this.panel === 'MTSMAIN') this.el.innerHTML = this.renderMainPanel();
    else if (this.panel === 'ISRBROBA') this.el.innerHTML = this.renderBrowsePanel();
    else if (this.panel === 'MTSADD') this.el.innerHTML = this.renderAddPanel();
    else if (this.panel === 'MTSINFO') this.el.innerHTML = this.renderInfoPanel();
    else if (this.panel === 'ISRUDLP' || this.panel === 'ISRUDLB') this.el.innerHTML = this.renderJclListPanel();
    else if (this.panel === 'MTSHELP') this.el.innerHTML = this.renderHelpPanel();

    this.bindEvents();
  }

  bindEvents() {
    const zcmd = this.el.querySelector('#zcmd-input');
    if (zcmd) {
      zcmd.focus();
      zcmd.setSelectionRange(zcmd.value.length, zcmd.value.length);
      zcmd.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = zcmd.value.trim();
          if (this.panel === 'ISRBROBA') this.handleBrowseCommand(val);
          else if (this.panel === 'ISRUDLP') this.handleJclListCommand(val);
          else this.executeOption(val);
        }
      });
    }

    this.el.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const opt = btn.getAttribute('data-opt');
        if (zcmd) zcmd.value = opt;
        this.executeOption(opt);
      });
    });

    this.el.querySelectorAll('.tn-pf-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.handlePFKey(Number(btn.getAttribute('data-pf'))));
    });

    this.el.querySelectorAll('[data-jcl-member]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedJclMember = btn.getAttribute('data-jcl-member');
        this.panel = 'ISRUDLB';
        this.render();
      });
    });

    const addForm = this.el.querySelector('#mts-add-form');
    if (addForm) {
      addForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(addForm);
        try {
          const added = await store.addTransaction(Object.fromEntries(fd.entries()));
          this.setMessage(`ADDED ${added.record.txnId} TO RAW.FEED. RUN OPT 19 OR 2!`, 'ok');
          this.callbacks.onInspectDataset?.('raw');
          const nextIdInput = addForm.querySelector('[name="txnId"]');
          if (nextIdInput) nextIdInput.value = `TXN${Math.floor(900420 + Math.random() * 500)}`;
        } catch (err) {
          this.setMessage(`SAVE FAILED: ${err.message}`, 'err');
        }
      });

      this.el.querySelector('#btn-add-cancel')?.addEventListener('click', () => this.handlePFKey(3));

      this.el.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = btn.getAttribute('data-preset');
          const setVal = (n, v) => { addForm.querySelector(`[name="${n}"]`).value = v; };
          setVal('txnId', `TXN${Math.floor(900425 + Math.random() * 500)}`);
          if (p === 'valid') {
            setVal('acctNo', '1000881200'); setVal('amount', '940.00'); setVal('currency', 'USD'); setVal('type', 'WIRE'); setVal('country', 'US'); setVal('merchant', 'MICROSOFT AZURE');
          } else if (p === 'bad-amt') {
            setVal('acctNo', '1000458210'); setVal('amount', '-450.00'); setVal('currency', 'USD'); setVal('type', 'POS'); setVal('country', 'IN'); setVal('merchant', 'CORRUPT NEGATIVE');
          } else if (p === 'frozen') {
            setVal('acctNo', '1000993312'); setVal('amount', '1100.00'); setVal('currency', 'EUR'); setVal('type', 'SEPA'); setVal('country', 'DE'); setVal('merchant', 'FROZEN ACCT WIRE');
          } else if (p === 'highval') {
            setVal('acctNo', '1000665501'); setVal('amount', '22500.00'); setVal('currency', 'USD'); setVal('type', 'WIRE'); setVal('country', 'US'); setVal('merchant', 'HIGH VALUE ESCROW');
          } else if (p === 'intl') {
            setVal('acctNo', '1000334490'); setVal('amount', '3200.00'); setVal('currency', 'EUR'); setVal('type', 'SWIFT'); setVal('country', 'FR'); setVal('merchant', 'AIRBUS TOULOUSE');
          }
        });
      });
    }
  }

  handleBrowseCommand(cmd) {
    const upper = cmd.toUpperCase();
    if (!upper) return;
    if (upper.startsWith('=')) return this.executeOption(upper);
    if (upper === 'END' || upper === 'RETURN') return this.handlePFKey(upper === 'END' ? 3 : 4);
    if (upper === 'TOP') { this.browseLine = 0; return this.render(); }
    if (upper === 'BOT' || upper === 'BOTTOM') {
      const ds = this.snap.datasets[this.browseKey];
      this.browseLine = Math.max(0, ds.lines.length - 12);
      return this.render();
    }
    if (upper.startsWith('F ') || upper.startsWith('FIND ')) {
      return this.runBrowseFind(upper.replace(/^(FIND|F)\s+/, '').replace(/['"]/g, ''), false);
    }
    this.setMessage(`UNKNOWN BROWSE COMMAND '${upper}'. TRY: FIND <TXT>, TOP, BOT, =19`, 'err');
  }

  handleJclListCommand(cmd) {
    const upper = cmd.toUpperCase();
    if (upper.startsWith('=')) return this.executeOption(upper);
    if (upper.startsWith('S ')) {
      const mem = upper.slice(2).trim();
      if (this.snap.jclMembers[mem]) {
        this.selectedJclMember = mem;
        this.panel = 'ISRUDLB';
        return this.render();
      }
    }
    this.setMessage("USE 'S <MEMBER>' OR CLICK A MEMBER NAME.", 'err');
  }
}
