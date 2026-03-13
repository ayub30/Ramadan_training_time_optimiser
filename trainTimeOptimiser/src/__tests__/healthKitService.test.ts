/**
 * RED tests for HealthKit service (REQ-U1).
 * Imports from a path that does not yet exist — tests fail until healthkit.ts is created.
 */
import { fetchHealthData, HealthData } from '../../src/services/healthkit';

describe('fetchHealthData', () => {
  it('returns HealthData with sleep and steps fields', async () => {
    const data: HealthData = await fetchHealthData();
    expect(data).toHaveProperty('sleep');
    expect(data).toHaveProperty('steps');
  });

  it('sleep object has sleepDuration, sleepDebt, sleepConsistency', async () => {
    const data: HealthData = await fetchHealthData();
    expect(typeof data.sleep.sleepDuration).toBe('number');
    expect(typeof data.sleep.sleepDebt).toBe('number');
    expect(typeof data.sleep.sleepConsistency).toBe('number');
  });

  it('steps object has stepsTotal and stepsLast3h function', async () => {
    const data: HealthData = await fetchHealthData();
    expect(typeof data.steps.stepsTotal).toBe('number');
    expect(typeof data.steps.stepsLast3h).toBe('function');
  });

  it('stepsLast3h returns a number for a given slot date', async () => {
    const data: HealthData = await fetchHealthData();
    const slot = new Date();
    const result = data.steps.stepsLast3h(slot);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThanOrEqual(0);
  });

  it('in dev mode returns mock data without calling HealthKit native', async () => {
    const data: HealthData = await fetchHealthData();
    // In __DEV__ mode, mock values are deterministic
    expect(data.sleep.sleepDuration).toBe(7.5);
    expect(data.sleep.sleepDebt).toBe(0.5);
    expect(data.sleep.sleepConsistency).toBe(0.8);
    expect(data.steps.stepsTotal).toBe(4200);
  });
});
