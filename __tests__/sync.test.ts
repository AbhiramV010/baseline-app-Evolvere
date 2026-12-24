jest.mock('../src/lib/data', () => ({
  hasDemoDays: jest.fn(),
  replaceDays: jest.fn(),
  saveDays: jest.fn(),
  updateUserDoc: jest.fn(),
}));
jest.mock('../src/lib/googleHealth', () => ({ connectGoogleHealth: jest.fn(), fetchDailyMetrics: jest.fn() }));

import { hasDemoDays, replaceDays, updateUserDoc } from '../src/lib/data';
import { fetchDailyMetrics } from '../src/lib/googleHealth';
import { connectAndImportGoogleHealth } from '../src/lib/sync';

const day = { date: '2026-12-20', sleepMin: 440, restingHr: 62, hrv: 45 };

describe('connecting Fitbit', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(hasDemoDays).mockResolvedValue(false);
  });

  it('replaces stored days when the import returned data', async () => {
    jest.mocked(fetchDailyMetrics).mockResolvedValue([day]);
    expect(await connectAndImportGoogleHealth('u1')).toBe(1);
    expect(replaceDays).toHaveBeenCalledWith('u1', [day], 'google-health');
  });

  it('leaves stored days alone when the import returned nothing', async () => {
    jest.mocked(fetchDailyMetrics).mockResolvedValue([]);
    expect(await connectAndImportGoogleHealth('u1')).toBe(0);
    expect(replaceDays).not.toHaveBeenCalled();
    expect(updateUserDoc).toHaveBeenCalledWith('u1', { source: 'google-health' });
  });

  it('leaves stored days alone when the fetch fails', async () => {
    jest.mocked(fetchDailyMetrics).mockRejectedValue(new Error('offline'));
    await expect(connectAndImportGoogleHealth('u1')).rejects.toThrow('offline');
    expect(replaceDays).not.toHaveBeenCalled();
    expect(updateUserDoc).not.toHaveBeenCalled();
  });

  it('does not relabel demo days as Fitbit data after an empty import', async () => {
    jest.mocked(fetchDailyMetrics).mockResolvedValue([]);
    jest.mocked(hasDemoDays).mockResolvedValue(true);
    await connectAndImportGoogleHealth('u1');
    expect(updateUserDoc).not.toHaveBeenCalled();
  });
});
