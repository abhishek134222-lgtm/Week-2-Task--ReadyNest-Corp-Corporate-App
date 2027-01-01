import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { ContactEnquiry, EnquiryStatus } from '../../types';
import { OriginMenu, SkeletonBlock } from '../motion/MotionPrimitives';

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
              <OriginMenu
                ariaLabel="Enquiry status"
                trigger={(open) => (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold">
                    <span>{e.status}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </span>
                )}
              >
                {(close) =>
                  (['NEW', 'IN_REVIEW', 'RESOLVED'] as EnquiryStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        if (status !== e.status) void updateStatus(e.id, status);
                      }}
                      className={`w-full text-left rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        status === e.status
                          ? 'bg-indigo-50 dark:bg-sky-950/60 text-indigo-700 dark:text-sky-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      {status}
                    </button>
                  ))
                }
              </OriginMenu>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

