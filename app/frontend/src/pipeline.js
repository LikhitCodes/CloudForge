import { store } from './store.js';

const NODES = [
  { id: 'act-add', kind: 'job', opt: 4, title: 'Add Transaction', sub: 'MTSADD -> RAW.FEED', x: 20, y: 150, w: 155, h: 64, action: 'add' },
  { id: 'ds-raw', kind: 'ds', dsKey: 'raw', opt: 1, title: 'RAW.FEED', sub: 'PS FB 120', x: 20, y: 58, w: 155, h: 64 },
  { id: 'job-sort', kind: 'job', jobKey: 'sort', opt: 2, title: 'MTSSORT', sub: 'PGM=SORT (DFSORT)', x: 205, y: 58, w: 140, h: 64 },
  { id: 'ds-sorted', kind: 'ds', dsKey: 'sorted', opt: 3, title: 'SORTED.FEED', sub: 'PS FB 120', x: 205, y: 150, w: 140, h: 64 },

  { id: 'job-clean', kind: 'job', jobKey: 'clean', opt: 7, title: 'MTSCLEAN', sub: 'PGM=MTSCLN01', x: 390, y: 58, w: 148, h: 64 },
  { id: 'ds-cleaned', kind: 'ds', dsKey: 'cleaned', opt: 8, title: 'CLEANED.TXN', sub: 'PS FB 120', x: 565, y: 35, w: 148, h: 58 },
  { id: 'ds-rejected', kind: 'ds', dsKey: 'rejected', opt: 9, title: 'REJECTED.TXN', sub: 'ERR-AMT/ACCT/DUP', x: 565, y: 108, w: 148, h: 58 },

  { id: 'job-valid', kind: 'job', jobKey: 'valid', opt: 10, title: 'MTSVALID', sub: 'PGM=MTSVAL02', x: 390, y: 195, w: 148, h: 64 },
  { id: 'ds-acct', kind: 'ds', dsKey: 'acctMaster', opt: 23, title: 'ACCT.MASTER', sub: 'VSAM KSDS KEY=10', x: 390, y: 288, w: 148, h: 62 },
  { id: 'ds-validated', kind: 'ds', dsKey: 'validated', opt: 11, title: 'VALIDATED.TXN', sub: 'APPROVED TXNS', x: 565, y: 185, w: 148, h: 58 },
  { id: 'ds-anomalies', kind: 'ds', dsKey: 'anomalies', opt: 12, title: 'ANOMALIES.TXN', sub: 'HIGH-VAL / FROZEN', x: 565, y: 258, w: 148, h: 58 },

  { id: 'job-audit', kind: 'job', jobKey: 'audit', opt: 5, title: 'MTSAUDIT', sub: 'PGM=MTSAUD03', x: 205, y: 372, w: 140, h: 62 },
  { id: 'ds-audit', kind: 'ds', dsKey: 'auditReport', opt: 6, title: 'AUDIT.REPORT', sub: 'FBA 80 CONTROL', x: 390, y: 372, w: 148, h: 62 },

  { id: 'job-recon', kind: 'job', jobKey: 'recon', opt: 13, title: 'MTSRECON', sub: 'PGM=MTSREC04', x: 755, y: 185, w: 145, h: 66 },
  { id: 'ds-matched', kind: 'ds', dsKey: 'matched', opt: 14, title: 'MATCHED.TXN', sub: '1:1 CLEARED', x: 935, y: 32, w: 162, h: 54 },
  { id: 'ds-mismatch', kind: 'ds', dsKey: 'mismatch', opt: 15, title: 'MISMATCH.TXN', sub: 'FEE / AMT BREAKS', x: 935, y: 98, w: 162, h: 54 },
  { id: 'ds-intl', kind: 'ds', dsKey: 'intl', opt: 16, title: 'INTL.TXN', sub: 'SWIFT / SEPA / FX', x: 935, y: 164, w: 162, h: 54 },
  { id: 'ds-settl', kind: 'ds', dsKey: 'settl', opt: 17, title: 'SETTL.TXN', sub: 'CORRIDOR NETTING', x: 935, y: 230, w: 162, h: 54 },
  { id: 'ds-summary', kind: 'ds', dsKey: 'summary', opt: 18, title: 'RECON.SUMMARY', sub: 'CONTROL TOTALS', x: 935, y: 296, w: 162, h: 54 },

  { id: 'job-master', kind: 'job', jobKey: 'master', opt: 19, title: 'MTSMAST — Master Job', sub: 'RUNS OPT 2 -> 7 -> 10 -> 5 -> 13', x: 755, y: 374, w: 342, h: 62 }
];

const EDGES = [
  { from: 'act-add', to: 'ds-raw', step: 'add' },
  { from: 'ds-raw', to: 'job-sort', step: 'sort' },
  { from: 'job-sort', to: 'ds-sorted', step: 'sort' },
  { from: 'ds-sorted', to: 'job-clean', step: 'clean' },
  { from: 'job-clean', to: 'ds-cleaned', step: 'clean' },
  { from: 'job-clean', to: 'ds-rejected', step: 'clean', tone: 'reject' },
  { from: 'ds-cleaned', to: 'job-valid', step: 'valid' },
  { from: 'ds-acct', to: 'job-valid', step: 'valid' },
  { from: 'job-valid', to: 'ds-validated', step: 'valid' },
  { from: 'job-valid', to: 'ds-anomalies', step: 'valid', tone: 'reject' },
  { from: 'ds-sorted', to: 'job-audit', step: 'audit' },
  { from: 'ds-validated', to: 'job-audit', step: 'audit' },
  { from: 'job-audit', to: 'ds-audit', step: 'audit' },
  { from: 'ds-validated', to: 'job-recon', step: 'recon' },
  { from: 'job-recon', to: 'ds-matched', step: 'recon' },
  { from: 'job-recon', to: 'ds-mismatch', step: 'recon', tone: 'reject' },
  { from: 'job-recon', to: 'ds-intl', step: 'recon' },
  { from: 'job-recon', to: 'ds-settl', step: 'recon' },
  { from: 'job-recon', to: 'ds-summary', step: 'recon' }
];

export class PipelineView {
  constructor(emulator) {
    this.emulator = emulator;
    this.svgEl = document.getElementById('pipeline-svg');
    this.nodesEl = document.getElementById('pipeline-nodes');
    this.selectedNodeId = 'ds-raw';
    this.selectedSpoolIdx = 0;

    this.renderStaticStructure();
    store.subscribe(() => this.refresh());
    this.refresh();
  }

  buildEdgePath(a, b) {
    if (Math.abs(a.x - b.x) < 30) {
      const x1 = a.x + a.w / 2;
      const y1 = a.y < b.y ? a.y + a.h : a.y;
      const x2 = b.x + b.w / 2;
      const y2 = a.y < b.y ? b.y : b.y + b.h;
      const my = (y1 + y2) / 2;
      return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
    }
    const goRight = a.x < b.x;
    const x1 = goRight ? a.x + a.w : a.x;
    const y1 = a.y + a.h / 2;
    const x2 = goRight ? b.x : b.x + b.w;
    const y2 = b.y + b.h / 2;
    const dx = Math.abs(x2 - x1) * 0.45;
    const c1x = goRight ? x1 + dx : x1 - dx;
    const c2x = goRight ? x2 - dx : x2 + dx;
    return `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
  }

  renderStaticStructure() {
    const nodeMap = new Map(NODES.map((n) => [n.id, n]));
    const defs = `
      <defs>
        <marker id="arrow-idle" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#3a4c6e"></path>
        </marker>
        <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#00e5ff"></path>
        </marker>
        <marker id="arrow-done" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#288557"></path>
        </marker>
      </defs>
    `;
    const pathsHtml = EDGES.map((e, idx) => {
      const d = this.buildEdgePath(nodeMap.get(e.from), nodeMap.get(e.to));
      return `<path id="edge-${idx}" class="pipe-edge ${e.tone === 'reject' ? 'is-reject' : ''}" d="${d}" marker-end="url(#arrow-idle)"></path>`;
    }).join('');
    this.svgEl.innerHTML = defs + pathsHtml;

    const stageLabels = `
      <div class="pnode-stage-label" style="left:20px; top:14px;">1. Ingestion &amp; Sort</div>
      <div class="pnode-stage-label" style="left:390px; top:14px;">2. Cleaning &amp; VSAM Validation</div>
      <div class="pnode-stage-label" style="left:205px; top:346px;">3. Audit Controls</div>
      <div class="pnode-stage-label" style="left:755px; top:14px;">4. Nostro Reconciliation &amp; Settlement</div>
    `;

    const nodesHtml = NODES.map((n) => `
      <div id="pnode-${n.id}" class="pnode kind-${n.kind}" style="left:${n.x}px; top:${n.y}px; width:${n.w}px; height:${n.h}px;" data-node-id="${n.id}">
        <div class="pnode-top">
          <span class="pnode-opt ${n.kind === 'job' ? 'job-badge' : ''}">OPT ${n.opt}</span>
          <span class="pnode-count" id="cnt-${n.id}">--</span>
        </div>
        <div class="pnode-title">${n.title}</div>
        <div class="pnode-sub">${n.sub}</div>
      </div>
    `).join('');

    this.nodesEl.innerHTML = stageLabels + nodesHtml;
    this.nodesEl.querySelectorAll('.pnode').forEach((el) => {
      el.addEventListener('click', () => this.selectNode(el.getAttribute('data-node-id')));
    });
  }

  selectNode(nodeId) {
    this.selectedNodeId = nodeId;
    const node = NODES.find((n) => n.id === nodeId);
    if (node?.action === 'add') this.emulator.executeOption(4);
    this.refresh();
  }

  inspectDatasetByKey(dsKey) {
    const node = NODES.find((n) => n.dsKey === dsKey);
    if (node) { this.selectedNodeId = node.id; this.refresh(); }
  }

  inspectJobByKey(jobKey) {
    const node = NODES.find((n) => n.jobKey === jobKey);
    if (node) { this.selectedNodeId = node.id; this.refresh(); }
  }

  refresh() {
    const snap = store.snapshot;
    if (!snap) return;

    for (const n of NODES) {
      const el = document.getElementById(`pnode-${n.id}`);
      const cntEl = document.getElementById(`cnt-${n.id}`);
      if (!el || !cntEl) continue;

      el.classList.toggle('is-selected', n.id === this.selectedNodeId);
      el.classList.remove('state-running', 'state-stale', 'tone-ok', 'tone-warn', 'tone-err');

      if (n.kind === 'ds') {
        const ds = snap.datasets[n.dsKey];
        cntEl.textContent = `${ds.records.length} recs`;
        if (ds.stale) el.classList.add('state-stale');
        if (ds.tone === 'ok') el.classList.add('tone-ok');
        if (ds.tone === 'warn') el.classList.add('tone-warn');
        if (ds.tone === 'err') el.classList.add('tone-err');
      } else if (n.jobKey) {
        const st = snap.jobStatus[n.jobKey];
        if (st.status === 'RUNNING') {
          el.classList.add('state-running');
          cntEl.textContent = 'EXEC...';
        } else if (st.rc) {
          cntEl.textContent = `RC=${st.rc}`;
        } else {
          cntEl.textContent = 'READY';
        }
      } else {
        cntEl.textContent = 'ENTRY';
      }
    }

    EDGES.forEach((e, idx) => {
      const path = document.getElementById(`edge-${idx}`);
      if (!path) return;
      const isActive = store.activeStep === e.step;
      const jobDone = e.step !== 'add' && snap.jobStatus[e.step]?.status === 'DONE';
      path.classList.toggle('is-active', isActive);
      path.classList.toggle('is-done', !isActive && jobDone);
      path.setAttribute('marker-end', isActive ? 'url(#arrow-active)' : jobDone ? 'url(#arrow-done)' : 'url(#arrow-idle)');
    });

    const maxCcEl = document.getElementById('hdr-maxcc');
    if (maxCcEl) {
      maxCcEl.textContent = snap.system.lastMaxCC;
      maxCcEl.className = snap.system.lastMaxCC === '0000' ? 'status-ok' : 'status-warn';
    }

    const storageEl = document.getElementById('hdr-storage');
    if (storageEl) {
      storageEl.textContent = `FASTAPI (${snap.system.storeMode || 'IN-MEMORY'})`;
      storageEl.className = 'status-ok';
    }

    this.renderInspector(snap);
    this.renderSpool(snap);
  }

  renderInspector(snap) {
    const node = NODES.find((n) => n.id === this.selectedNodeId) || NODES[1];
    const badge = document.getElementById('insp-badge');
    const title = document.getElementById('insp-title');
    const meta = document.getElementById('insp-meta');
    const body = document.getElementById('insp-body');
    const actions = document.getElementById('insp-actions');

    if (node.kind === 'ds') {
      const ds = snap.datasets[node.dsKey];
      badge.textContent = `OPT ${node.opt} · DATASET`;
      badge.className = 'tag tag-ds';
      title.textContent = ds.dsn;
      meta.innerHTML = `
        <span>DSORG: <b>${ds.dsorg}</b></span>
        <span>RECFM: <b>${ds.recfm}</b></span>
        <span>LRECL: <b>${ds.lrecl}</b></span>
        <span>RECS: <b>${ds.records.length}</b></span>
        <span>STATUS: <b class="${ds.stale ? 'status-warn' : 'status-ok'}">${ds.stale ? 'STALE' : 'FRESH'}</b></span>
      `;
      actions.innerHTML = `<button class="btn btn-ghost btn-xs" id="insp-open-3270">Open in 3270 (Opt ${node.opt})</button>`;
      document.getElementById('insp-open-3270')?.addEventListener('click', () => this.emulator.executeOption(node.opt));

      if (!ds.records.length && node.dsKey !== 'auditReport' && node.dsKey !== 'summary') {
        body.innerHTML = `<div class="muted" style="padding:12px 0;">Dataset is empty. Run Option <strong>${node.opt === 3 ? 2 : node.opt <= 9 ? 7 : node.opt <= 12 ? 10 : 13}</strong> or click <strong>Run Master Job (19)</strong>.</div>`;
        return;
      }

      if (node.dsKey === 'auditReport' || node.dsKey === 'summary') {
        body.innerHTML = `<pre class="jcl-code">${this.escapeHtml(ds.lines.join('\n'))}</pre>`;
      } else if (node.dsKey === 'acctMaster') {
        body.innerHTML = this.buildTable(
          ['ACCT NO', 'HOLDER', 'BRANCH', 'CTRY', 'STATUS', 'DAILY LIMIT', 'RISK'],
          ds.records.map((a) => [
            a.acctNo, a.holder, a.branch, a.country,
            `<span class="badge-pill ${a.status === 'ACTIVE' ? 'bp-ok' : 'bp-err'}">${a.status}</span>`,
            Number(a.dailyLimit).toFixed(2),
            a.riskTier
          ])
        );
      } else if (node.dsKey === 'settl') {
        body.innerHTML = this.buildTable(
          ['CORRIDOR', 'CCY', 'TXNS', 'GROSS AMT', 'NET SETTLED'],
          ds.records.map((s) => [s.corridor, s.currency, s.count, s.grossAmount, s.netSettled])
        );
      } else {
        const extraHeader = node.dsKey === 'rejected'
          ? 'REJECT REASON'
          : node.dsKey === 'anomalies'
          ? 'ANOMALY FLAG'
          : node.dsKey === 'mismatch'
          ? 'MISMATCH / DELTA'
          : node.dsKey === 'matched'
          ? 'BANK REF'
          : node.dsKey === 'intl'
          ? 'FX CORRIDOR'
          : 'MERCHANT';

        body.innerHTML = this.buildTable(
          ['TXN ID', 'ACCT NO', 'DATE', 'AMOUNT', 'CCY', 'TYPE', extraHeader],
          ds.records.map((r) => [
            r.txnId, r.acctNo, r.date, r.amount, r.currency, r.type,
            node.dsKey === 'rejected'
              ? `<span class="badge-pill bp-err">${r.reason}</span>`
              : node.dsKey === 'anomalies'
              ? `<span class="badge-pill bp-warn">${r.flag}</span>`
              : node.dsKey === 'mismatch'
              ? `<span class="badge-pill bp-err">${r.reason}</span>`
              : node.dsKey === 'matched'
              ? `<span class="badge-pill bp-ok">${r.bankRef}</span>`
              : node.dsKey === 'intl'
              ? `<span class="badge-pill bp-info">${r.corridor}</span>`
              : r.merchant
          ])
        );
      }
    } else {
      const jclName = node.jobKey ? snap.jobStatus[node.jobKey].name : 'MTSADD';
      const jclSrc = snap.jclMembers[jclName] || '// Interactive ISPF Panel MTSADD (Option 4)';
      badge.textContent = `OPT ${node.opt} · JCL JOB`;
      badge.className = 'tag tag-job';
      title.textContent = `${jclName} (${node.title})`;
      meta.innerHTML = `<span>LIBRARY: <b>Z88098.MTS.JCLLIB(${jclName})</b></span><span>STEP: <b>${node.sub}</b></span>`;
      actions.innerHTML = `<button class="btn btn-primary btn-xs" id="insp-run-job">▶ Execute Option ${node.opt}</button>`;
      document.getElementById('insp-run-job')?.addEventListener('click', () => this.emulator.executeOption(node.opt));
      body.innerHTML = `<pre class="jcl-code">${this.escapeHtml(jclSrc)}</pre>`;
    }
  }

  buildTable(headers, rows) {
    return `
      <table class="data-table">
        <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    `;
  }

  renderSpool(snap) {
    const jobsEl = document.getElementById('spool-jobs');
    const logEl = document.getElementById('spool-log');
    const cntEl = document.getElementById('spool-count');
    const jobs = snap.spoolJobs || [];

    cntEl.textContent = `${jobs.length} JOB${jobs.length === 1 ? '' : 'S'}`;
    if (!jobs.length) {
      jobsEl.innerHTML = '';
      logEl.textContent = 'Select or submit a JCL job (Options 2, 5, 7, 10, 13, 19) to inspect JESMSGLG & SYSOUT...';
      return;
    }

    if (this.selectedSpoolIdx >= jobs.length) this.selectedSpoolIdx = 0;

    jobsEl.innerHTML = jobs.map((j, idx) => `
      <div class="spool-job-row ${idx === this.selectedSpoolIdx ? 'active' : ''}" data-spool-idx="${idx}">
        <span class="tn-cyan">${j.jobName}</span>
        <span>${j.jobId}</span>
        <span class="${j.rc === '0000' ? 'status-ok' : 'status-warn'}">RC=${j.rc}</span>
        <span class="muted">${j.time} · OPT ${j.optionNum}</span>
      </div>
    `).join('');

    jobsEl.querySelectorAll('.spool-job-row').forEach((row) => {
      row.addEventListener('click', () => {
        this.selectedSpoolIdx = Number(row.getAttribute('data-spool-idx'));
        this.renderSpool(snap);
      });
    });

    logEl.textContent = jobs[this.selectedSpoolIdx].log;
  }

  escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
