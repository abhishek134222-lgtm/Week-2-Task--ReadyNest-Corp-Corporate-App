import { useCallback, useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { ContactEnquiry, EnquiryStatus } from '../../types';
import { SkeletonBlock } from '../motion/MotionPrimitives';

export function AdminEnquiriesTab() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiFetch<ContactEnquiry[]>('/api/admin/enquiries', { token });
      setEnquiries(data);
    } catch (err) {
      pushToast({
        title: 'Could not load enquiries',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [token, pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (id: number, status: EnquiryStatus) => {
    if (!token) return;
    try {
      await apiFetch(`/api/admin/enquiries/${id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      pushToast({ title: 'Enquiry status updated', variant: 'success' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (loading) return <SkeletonBlock className="h-48 w-full" />;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <Mail className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
        <span>Contact Enquiries ({enquiries.length})</span>
      </h2>
      {enquiries.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-white/10 p-6 text-sm text-slate-500">
          No enquiries received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((e) => (
            <div
              key={e.id}
              className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="font-bold text-sm">{e.subject}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  From {e.name} ({e.email})
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 pt-1">{e.message}</p>
              </div>
              <select
                value={e.status}
                onChange={(ev) => updateStatus(e.id, ev.target.value as EnquiryStatus)}
                className="shrink-0 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold"
              >
                <option value="NEW">NEW</option>
                <option value="IN_REVIEW">IN_REVIEW</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
