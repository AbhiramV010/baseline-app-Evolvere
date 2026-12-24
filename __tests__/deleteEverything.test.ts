jest.mock('../src/lib/auth', () => ({ confirmPassword: jest.fn(), deleteAccount: jest.fn() }));
jest.mock('../src/lib/data', () => ({ deleteAllUserData: jest.fn() }));
jest.mock('../src/lib/googleHealth', () => ({ disconnectGoogleHealth: jest.fn() }));

import { confirmPassword, deleteAccount } from '../src/lib/auth';
import { deleteAllUserData } from '../src/lib/data';
import { deleteEverything } from '../src/lib/deleteEverything';
import { disconnectGoogleHealth } from '../src/lib/googleHealth';

const calls: string[] = [];

describe('deleteEverything', () => {
  beforeEach(() => {
    calls.length = 0;
    const steps = { password: confirmPassword, google: disconnectGoogleHealth, data: deleteAllUserData, account: deleteAccount };
    for (const [name, step] of Object.entries(steps)) jest.mocked(step).mockImplementation(async () => void calls.push(name));
  });

  it('checks the password, then deletes the data, then the account', async () => {
    await deleteEverything('u1', 'secret', () => calls.push('confirmed'));
    expect(confirmPassword).toHaveBeenCalledWith('secret');
    expect(calls).toEqual(['password', 'confirmed', 'google', 'data', 'account']);
  });

  it('deletes nothing when the password is wrong', async () => {
    jest.mocked(confirmPassword).mockRejectedValueOnce(new Error('auth/wrong-password'));
    await expect(deleteEverything('u1', 'nope', () => calls.push('confirmed'))).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it('keeps the account when deleting the data fails, so the user can sign in and retry', async () => {
    jest.mocked(deleteAllUserData).mockRejectedValueOnce(new Error('offline'));
    await expect(deleteEverything('u1', 'secret', () => {})).rejects.toThrow('offline');
    expect(calls).not.toContain('account');
  });
});
