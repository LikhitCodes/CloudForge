import { ISPF_PANEL_SECTIONS } from './data.js';

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function renderISPFGuide(rootEl) {
  const sections = ISPF_PANEL_SECTIONS;

  rootEl.innerHTML = `
    <div class="guide-card">
      <h2>1. How ISPF Actually Works (Vite + Python Architecture)</h2>
      <p>ISPF (Interactive System Productivity Facility) sends block-mode <strong>3270 Data Streams</strong> between a TN3270 terminal and TSO/E. In this Vite + Python simulation, Vite renders the 3270 terminal &amp; pipeline UI, and Python FastAPI runs the batch engine and stores datasets in memory with zero database setup.</p>
      <div class="arch-flow">
        <div class="arch-box">
          <span class="mono-tag">LAYER 1 · VITE CLIENT</span>
          <h4>3270 UI &amp; SVG Pipeline</h4>
          <p>Renders the 80×24 grid, PF keys (F1–F12), and visual DAG flow via REST calls to Python.</p>
        </div>
        <div class="arch-box">
          <span class="mono-tag">LAYER 2 · PYTHON API</span>
          <h4>FastAPI + Uvicorn</h4>
          <p>Receives ISPF option submissions, adds transactions, and orchestrates the 5-step JCL pipeline.</p>
        </div>
        <div class="arch-box">
          <span class="mono-tag">LAYER 3 · BATCH ENGINE</span>
          <h4>DFSORT / COBOL / VSAM Logic</h4>
          <p>Sorts feeds, strips duplicates/invalid records, validates against Account Master, audits, and reconciles.</p>
        </div>
        <div class="arch-box">
          <span class="mono-tag">LAYER 4 · IN-MEMORY STATE</span>
          <h4>Zero-Database Store</h4>
          <p>Holds all sequential/VSAM datasets and JES2 spool logs in Python memory for instant reset and replay.</p>
        </div>
      </div>
    </div>

    <div class="guide-card">
      <h2>2. Interactive Anatomy of Your Panel (<code>MTSMAIN</code>)</h2>
      <p>Click any section of the ISPF Panel Definition (<code>ISPPLIB(MTSMAIN)</code>) below to see how your screenshot is built.</p>
      <div class="anatomy-grid">
        <div class="pan-source" id="pan-source-box">
          ${sections.map((s, i) => `
            <div class="pan-sec ${i === 0 ? 'active' : ''}" data-sec-idx="${i}">
              <div class="tn-cyan" style="font-weight:700; margin-bottom:2px;">/* ${s.title} */</div>
              <pre style="margin:0; white-space:pre-wrap;">${escapeHtml(s.code)}</pre>
            </div>
          `).join('')}
        </div>
        <div class="pan-explain" id="pan-explain-box"></div>
      </div>
    </div>

    <div class="guide-card">
      <h2>3. JES2 Batch Job Lifecycle</h2>
      <div class="jes-steps">
        <div class="jes-step"><h4>1. INPUT</h4><p><code>TSO SUBMIT</code> sends JCL to JES2 Internal Reader and assigns <code>JOB04128</code>.</p></div>
        <div class="jes-step"><h4>2. CONVERSION</h4><p>JCL syntax check, symbolic substitution (<code>&amp;SYSUID</code>), and catalog lookup.</p></div>
        <div class="jes-step"><h4>3. EXECUTION</h4><p>Initiator executes each <code>EXEC PGM=</code> step checking <code>COND=</code> return codes.</p></div>
        <div class="jes-step"><h4>4. OUTPUT</h4><p><code>JESMSGLG</code> and <code>SYSOUT</code> are buffered in SPOOL for review in SDSF.</p></div>
        <div class="jes-step"><h4>5. PURGE</h4><p>Spool space is freed after review or retention expiry.</p></div>
      </div>
    </div>

    <div class="guide-card">
      <h2>4. Dataset Types &amp; Essential ISPF PF Keys</h2>
      <div class="pf-ref-grid">
        <div class="pf-ref-item"><b>DSORG=PS</b><br /><span class="muted">Fixed-width sequential files (<code>RAW.FEED</code>, <code>CLEANED.TXN</code>)</span></div>
        <div class="pf-ref-item"><b>VSAM KSDS</b><br /><span class="muted">Indexed Account Master lookup (<code>ACCT.MASTER</code>, Opt 23)</span></div>
        <div class="pf-ref-item"><b>PDS/PDSE</b><br /><span class="muted">Member library (<code>Z88098.MTS.JCLLIB</code>, Opt 25)</span></div>
        <div class="pf-ref-item"><b>F1 / F3 / F4</b><br /><span class="muted">HELP / END (back) / RETURN (main menu)</span></div>
        <div class="pf-ref-item"><b>F7 / F8 / F10 / F11</b><br /><span class="muted">Scroll UP / DOWN / LEFT / RIGHT in Browse</span></div>
        <div class="pf-ref-item"><b>F12 / =19</b><br /><span class="muted">RETRIEVE previous cmd / ISPF direct jump</span></div>
      </div>
    </div>
  `;

  const explainBox = rootEl.querySelector('#pan-explain-box');
  const renderExplain = (idx) => {
    const s = sections[idx];
    explainBox.innerHTML = `
      <div>
        <span class="tag tag-ds">ISPF PANEL SECTION</span>
        <h3 style="margin:6px 0 4px; color:#fff;">${s.title}</h3>
        <p style="margin:0; color:var(--text-main); line-height:1.55;">${s.explain}</p>
      </div>
      <div style="background:#080c13; border:1px solid var(--border); border-radius:6px; padding:10px; font-family:var(--font-mono); font-size:11px; color:#9ae6b4;">
        <div>3270 Attribute Legend:</div>
        <div><span class="tn-white">%</span> = High-Intensity White Protected Text</div>
        <div><span class="tn-cyan">+</span> = Low-Intensity Turquoise Protected Text</div>
        <div><span class="tn-red">_</span> = High-Intensity Red Unprotected Input Field</div>
        <div><span class="tn-cyan">!</span> = Dynamic Output Variable (&amp;ZDATE, &amp;ZUSER)</div>
      </div>
    `;
  };
  renderExplain(0);

  rootEl.querySelectorAll('.pan-sec').forEach((sec) => {
    sec.addEventListener('click', () => {
      rootEl.querySelectorAll('.pan-sec').forEach((x) => x.classList.remove('active'));
      sec.classList.add('active');
      renderExplain(Number(sec.getAttribute('data-sec-idx')));
    });
  });
}
