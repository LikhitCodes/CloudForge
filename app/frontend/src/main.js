import './style.css';
import { store } from './store.js';
import { TN3270Emulator } from './emulator.js';
import { PipelineView } from './pipeline.js';
import { renderISPFGuide } from './ispf-guide.js';

document.addEventListener('DOMContentLoaded', async () => {
  const screenEl = document.getElementById('tn3270-screen');
  const workspace = document.getElementById('workspace');
  const guidePane = document.getElementById('pane-ispf-guide');
  const guideRoot = document.getElementById('ispf-guide-root');

  let pipelineView = null;

  const emulator = new TN3270Emulator(screenEl, {
    onInspectDataset: (dsKey) => pipelineView?.inspectDatasetByKey(dsKey),
    onInspectJob: (jobKey) => pipelineView?.inspectJobByKey(jobKey)
  });

  pipelineView = new PipelineView(emulator);
  renderISPFGuide(guideRoot);

  // View Switcher
  const tabBtns = document.querySelectorAll('.tab-btn');
  function setViewMode(mode) {
    tabBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-view') === mode));
    workspace.classList.remove('mode-dual', 'mode-terminal', 'mode-pipeline', 'mode-guide');
    guidePane.classList.add('hidden');
    if (mode === 'dual') workspace.classList.add('mode-dual');
    else if (mode === 'terminal') workspace.classList.add('mode-terminal');
    else if (mode === 'pipeline') workspace.classList.add('mode-pipeline');
    else if (mode === 'ispf-guide') {
      workspace.classList.add('mode-guide');
      guidePane.classList.remove('hidden');
    }
  }
  tabBtns.forEach((btn) => btn.addEventListener('click', () => setViewMode(btn.getAttribute('data-view'))));

  // Vista Toolbar PF Keys
  document.querySelectorAll('.vista-toolbar [data-pf]').forEach((btn) => {
    btn.addEventListener('click', () => emulator.handlePFKey(Number(btn.getAttribute('data-pf'))));
  });
  document.getElementById('btn-quick-add')?.addEventListener('click', () => emulator.executeOption(4));

  // Master Job Button
  const runMasterBtn = document.getElementById('btn-run-master');
  runMasterBtn?.addEventListener('click', () => emulator.executeOption(19));

  // CRT Scanlines Toggle
  const crtBtn = document.getElementById('btn-crt-toggle');
  crtBtn?.addEventListener('click', () => {
    const on = document.body.classList.toggle('crt-on');
    crtBtn.textContent = on ? 'CRT: ON' : 'CRT: OFF';
  });

  // Reset Datasets
  document.getElementById('btn-reset-all')?.addEventListener('click', async () => {
    await store.reset();
    emulator.panel = 'MTSMAIN';
    emulator.message = 'DATASETS & SPOOL RESET TO INITIAL SEED STATE.';
    emulator.messageType = 'info';
    emulator.render();
  });

  store.subscribe((ev) => {
    if (runMasterBtn) runMasterBtn.disabled = store.isRunning;
    if (ev.type === 'init') emulator.render();
  });

  // Global F1-F12 shortcuts
  document.addEventListener('keydown', (e) => {
    const match = /^F(\d{1,2})$/.exec(e.key);
    if (match) {
      const pf = Number(match[1]);
      if (pf >= 1 && pf <= 12) {
        e.preventDefault();
        emulator.handlePFKey(pf);
      }
    }
  });

  // Load initial state from Python backend
  try {
    await store.init();
  } catch (err) {
    emulator.setMessage(`BACKEND CONNECTION ERROR: ${err.message}`, 'err');
    const storageEl = document.getElementById('hdr-storage');
    if (storageEl) {
      storageEl.textContent = 'BACKEND OFFLINE';
      storageEl.className = 'status-err';
    }
  }
});
