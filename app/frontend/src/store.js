import { api } from './api.js';

class MTSStore {
  constructor() {
    this.subscribers = new Set();
    this.isRunning = false;
    this.activeStep = null;
    this.cmdHistory = [];
    this.snapshot = null;
  }

  subscribe(fn) {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  emit(event = { type: 'state' }) {
    for (const fn of this.subscribers) fn(event, this);
  }

  async init() {
    this.snapshot = await api.getState();
    this.emit({ type: 'init' });
  }

  async addTransaction(txn) {
    const res = await api.addTransaction(txn);
    this.snapshot = res.snapshot;
    this.emit({ type: 'txn-added', added: res.added });
    return res.added;
  }

  async submitJob(optionNum, animDelayMs = 450) {
    if (this.isRunning) return null;
    this.isRunning = true;

    const keyMap = { 2: 'sort', 7: 'clean', 10: 'valid', 5: 'audit', 13: 'recon' };

    if (optionNum === 19) {
      this.emit({ type: 'master-start' });
      const steps = ['sort', 'clean', 'valid', 'audit', 'recon'];
      // Run visual animation steps while backend executes and saves to S3
      const apiPromise = api.submitJob(19);
      for (const stepKey of steps) {
        this.activeStep = stepKey;
        if (this.snapshot?.jobStatus?.[stepKey]) {
          this.snapshot.jobStatus[stepKey].status = 'RUNNING';
        }
        this.emit({ type: 'job-start', jobKey: stepKey });
        await new Promise((r) => setTimeout(r, animDelayMs));
      }
      try {
        const res = await apiPromise;
        this.snapshot = res.snapshot;
        this.activeStep = null;
        this.isRunning = false;
        this.emit({ type: 'master-done', outcome: res.outcome });
        return res.outcome;
      } catch (err) {
        this.activeStep = null;
        this.isRunning = false;
        this.emit({ type: 'error', error: err });
        throw err;
      }
    }

    const jobKey = keyMap[optionNum];
    this.activeStep = jobKey;
    if (this.snapshot?.jobStatus?.[jobKey]) {
      this.snapshot.jobStatus[jobKey].status = 'RUNNING';
    }
    this.emit({ type: 'job-start', jobKey });

    try {
      const [res] = await Promise.all([
        api.submitJob(optionNum),
        new Promise((r) => setTimeout(r, animDelayMs))
      ]);
      this.snapshot = res.snapshot;
      this.activeStep = null;
      this.isRunning = false;
      this.emit({ type: 'job-done', jobKey, outcome: res.outcome });
      return res.outcome;
    } catch (err) {
      this.activeStep = null;
      this.isRunning = false;
      await this.init().catch(() => {});
      this.emit({ type: 'error', error: err });
      throw err;
    }
  }

  async reset() {
    const res = await api.resetAll();
    this.snapshot = res.snapshot;
    this.activeStep = null;
    this.isRunning = false;
    this.emit({ type: 'reset' });
  }
}

export const store = new MTSStore();
