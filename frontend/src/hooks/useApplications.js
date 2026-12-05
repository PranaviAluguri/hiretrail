import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';

export default function useApplications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const { data } = await api.get('/applications');
      setApps(data);
    } catch {
      toast.error('Could not load applications', { id: 'apps-error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { apps, setApps, loading, reload };
}
