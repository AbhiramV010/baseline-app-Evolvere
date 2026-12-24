import { confirmPassword, deleteAccount } from './auth';
import { deleteAllUserData } from './data';
import { disconnectGoogleHealth } from './googleHealth';

/**
 * Deletes the user's data and their sign-in account. The password is checked first, so a wrong
 * password or a refused account deletion can't leave things half deleted. The data goes before
 * the account, because only a signed-in user may delete their own data.
 */
export async function deleteEverything(uid: string, password: string, onConfirmed: () => void): Promise<void> {
  await confirmPassword(password);
  onConfirmed();
  await disconnectGoogleHealth();
  await deleteAllUserData(uid);
  await deleteAccount();
}
