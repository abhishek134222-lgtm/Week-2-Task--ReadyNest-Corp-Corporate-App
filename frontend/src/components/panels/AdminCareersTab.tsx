import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Briefcase, ChevronDown, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { ApplicationStatus, JobApplication, JobOpening, JobStatus } from '../../types';
import { GlassModal, OriginMenu, OriginSelect, ProgressButton, SkeletonBlock } from '../motion/MotionPrimitives';

export function AdminCareersTab() {
  const { token } = useAuth();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);

  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('FULL_TIME');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingJob, setEditingJob] = useState<JobOpening | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editEmploymentType, setEditEmploymentType] = useState('FULL_TIME');
  const [editDescription, setEditDescription] = useState('');
  const [editRequirements, setEditRequirements] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [jList, aList] = await Promise.all([
        apiFetch<JobOpening[]>('/api/admin/jobs', { token }),
        apiFetch<JobApplication[]>('/api/admin/applications', { token }),
      ]);
      setJobs(jList);
      setApplications(aList);
    } catch (err) {
      pushToast({
        title: 'Failed to load careers data',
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

  const handleCreateJob = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreating(true);
    try {
      await apiFetch('/api/admin/jobs', {
        method: 'POST',
        token,
        body: JSON.stringify({
          title,
          department,
          location,
          employmentType,
          description,
          requirements: requirements || undefined,
        }),
      });
      setTitle('');
      setDepartment('');
      setLocation('');
      setDescription('');
      setRequirements('');
      pushToast({ title: 'Job opening published', variant: 'success' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Could not create job',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const toggleJobStatus = async (job: JobOpening) => {
    if (!token) return;
    const next: JobStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    try {
      await apiFetch(`/api/admin/jobs/${job.id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: next }),
      });
      pushToast({ title: `Job marked ${next}`, variant: 'info' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const openEdit = (job: JobOpening) => {
    setEditingJob(job);
    setEditTitle(job.title);
    setEditDepartment(job.department);
    setEditLocation(job.location);
    setEditEmploymentType(job.employmentType);
    setEditDescription(job.description);
    setEditRequirements(job.requirements ?? '');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingJob) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/api/admin/jobs/${editingJob.id}`, {
        method: 'PUT',
        token,
        skipAuthHandler: true,
        body: JSON.stringify({
          title: editTitle,
          department: editDepartment,
          location: editLocation,
          employmentType: editEmploymentType,
          description: editDescription,
          requirements: editRequirements || undefined,
        }),
      });
      pushToast({ title: 'Job opening updated', variant: 'success' });
      setEditingJob(null);
      await load();
    } catch (err) {
      pushToast({
        title: 'Could not update job',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteJob = async (job: JobOpening) => {
    if (!token) return;
    try {
      await apiFetch(`/api/admin/jobs/${job.id}`, {
        method: 'DELETE',
        token,
        skipAuthHandler: true,
      });
      pushToast({ title: `Deleted "${job.title}"`, variant: 'info' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const updateAppStatus = async (id: number, status: ApplicationStatus) => {
    if (!token) return;
    try {
      await apiFetch(`/api/admin/applications/${id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      pushToast({ title: 'Application status updated', variant: 'success' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  if (loading) return <SkeletonBlock className="h-56 w-full" />;

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleCreateJob}
        className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-6 space-y-3"
      >
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
          <span>Create Job Opening</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Role title"
            className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            minLength={2}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Department"
            className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            minLength={2}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Remote)"
            className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <OriginSelect
            ariaLabel="Employment type"
            value={employmentType}
            onChange={setEmploymentType}
            options={[
              { value: 'FULL_TIME', label: 'Full Time' },
              { value: 'PART_TIME', label: 'Part Time' },
              { value: 'CONTRACT', label: 'Contract' },
              { value: 'INTERNSHIP', label: 'Internship' },
            ]}
          />
        </div>
        <textarea
          required
          minLength={10}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Role description..."
          className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="Requirements (optional)..."
          className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        <ProgressButton
          type="submit"
          loading={creating}
          className="rounded-xl px-5 py-2 text-sm font-semibold bg-indigo-600 text-white"
        >
          Publish Opening
        </ProgressButton>
      </form>

      <div className="space-y-3">
        <h3 className="text-base font-bold">Job Openings ({jobs.length})</h3>
        {jobs.map((j) => (
          <div
            key={j.id}
            className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <p className="font-bold text-sm">{j.title}</p>
              <p className="text-xs text-slate-500">
                {j.department} &bull; {j.location} &bull; {j.status}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(j)}
                aria-label={`Edit ${j.title}`}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => toggleJobStatus(j)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  j.status === 'OPEN'
                    ? 'bg-amber-600 text-white'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {j.status === 'OPEN' ? 'Close Opening' : 'Reopen'}
              </button>
              <button
                type="button"
                onClick={() => deleteJob(j)}
                aria-label={`Delete ${j.title}`}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold">Applications ({applications.length})</h3>
        {applications.length === 0 ? (
          <p className="text-sm text-slate-500">No applications yet.</p>
        ) : (
          <div className="space-y-2.5">
            {applications.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 text-xs">
                  <p className="font-bold text-sm">
                    {a.applicantName} &rarr; {a.jobTitle}
                  </p>
                  <p className="text-slate-500">Verified email: {a.verifiedEmail}</p>
                  <a
                    href={a.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-sky-400 hover:underline pt-1"
                  >
                    <span>Resume Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <OriginMenu
                  ariaLabel="Application status"
                  trigger={(open) => (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold">
                      <span>{a.status}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </span>
                  )}
                >
                  {(close) =>
                    (['SUBMITTED', 'REVIEWING', 'SHORTLISTED', 'REJECTED'] as ApplicationStatus[]).map(
                      (status) => (
                        <button
                          key={status}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            close();
                            if (status !== a.status) void updateAppStatus(a.id, status);
                          }}
                          className={`w-full text-left rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                            status === a.status
                              ? 'bg-indigo-50 dark:bg-sky-950/60 text-indigo-700 dark:text-sky-300'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                          }`}
                        >
                          {status}
                        </button>
                      )
                    )
                  }
                </OriginMenu>
              </div>
            ))}
          </div>
        )}
      </div>

      <GlassModal
        open={editingJob !== null}
        onClose={() => setEditingJob(null)}
        title={editingJob ? `Edit: ${editingJob.title}` : 'Edit Job Opening'}
      >
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Role Title</label>
              <input
                type="text"
                required
                minLength={2}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <input
                type="text"
                required
                minLength={2}
                value={editDepartment}
                onChange={(e) => setEditDepartment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input
                type="text"
                required
                minLength={2}
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Employment Type</label>
              <OriginSelect
                ariaLabel="Edit employment type"
                value={editEmploymentType}
                onChange={setEditEmploymentType}
                options={[
                  { value: 'FULL_TIME', label: 'Full Time' },
                  { value: 'PART_TIME', label: 'Part Time' },
                  { value: 'CONTRACT', label: 'Contract' },
                  { value: 'INTERNSHIP', label: 'Internship' },
                ]}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Requirements (optional)</label>
            <textarea
              rows={3}
              value={editRequirements}
              onChange={(e) => setEditRequirements(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingJob(null)}
              className="rounded-xl px-4 py-2 text-xs font-semibold border border-slate-300 dark:border-white/15"
            >
              Cancel
            </button>
            <ProgressButton
              type="submit"
              loading={savingEdit}
              loadingText="Saving..."
              className="rounded-xl px-5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Save Changes
            </ProgressButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}

