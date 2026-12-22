import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/features/auth';

// Expiry alerts are only fetched for users who may see TMS notifications;
// other roles (e.g. Driver, Accounts) would just get a 403.
function useExpiryAlerts() {
  const { me, can } = useAuth();
  const allowed = !!me && can('tms.notification.view');
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!allowed) {
      setAlerts([]);
      setLoading(false);
      return;
    }
    async function fetchAlerts() {
      try {
        setLoading(true);
        const response = await axios.get('/api/tms/notifications/expiry-alerts');
        setAlerts(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }

    fetchAlerts();
  }, [allowed]);

  return { alerts, loading, error };
}

export { useExpiryAlerts };
export default useExpiryAlerts;
