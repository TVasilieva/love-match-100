import { useAuth } from '../context/AuthContext';
import { isAdminEmail } from '../constants/admin';

export function useIsAdmin() {
  const { user } = useAuth();
  return isAdminEmail(user?.email);
}
