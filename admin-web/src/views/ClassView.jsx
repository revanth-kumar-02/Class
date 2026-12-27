import { useEffect, useState } from 'react';
import { updateClassSettings } from '../api/adminApi.js';

export function ClassView({
  profile,
  stats,
  onSaved,
  onNotify,
}) {
  const [semester, setSemester] = useState(profile.semester);
  const [className, setClassName] = useState(profile.className);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSemester(profile.semester);
    setClassName(profile.className);
  }, [profile.semester, profile.className]);

  const hasChanges =
    semester !== profile.semester || className.trim() !== profile.className;

  async function handleSave(e) {
    e.preventDefault();
    if (saving || !className.trim()) return;
    setSaving(true);
    try {
      await updateClassSettings({
        classId: profile.classId,
        semester,
        name: className,
      });
      await onSaved();
      onNotify(
        'success',
        `Updated to ${className.trim()} · Semester ${semester} for all students.`,
      );
    } catch (err) {
      onNotify('error', err.message || 'Failed to update class settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active semester</div>
          <div className="stat-value">Sem {profile.semester}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Registered students</div>
          <div className="stat-value">{stats.members}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Allowlist entries</div>
          <div className="stat-value">{stats.allowlist}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Expired assignments</div>
          <div className="stat-value">{stats.expired}</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Class semester and name</h2>
            <p className="card-subtitle">
              Every student profile reads its semester from this class record.
              Saving applies immediately across the mobile app.
            </p>
          </div>
          {hasChanges && <span className="badge badge-amber">Unsaved</span>}
        </div>

        <form onSubmit={handleSave}>
          <div className="field" style={{ maxWidth: 420 }}>
            <label htmlFor="class-name">Class name</label>
            <input
              id="class-name"
              className="input"
              type="text"
              required
              value={className}
              onChange={(e) => setClassName(e.target.value)}
            />
          </div>

          <div className="field" style={{ marginTop: 18 }}>
            <label>Select semester</label>
            <div className="semester-grid" role="radiogroup" aria-label="Semester">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <button
                  key={sem}
                  type="button"
                  role="radio"
                  aria-checked={semester === sem}
                  className={`sem-btn ${semester === sem ? 'selected' : ''}`}
                  onClick={() => setSemester(sem)}
                >
                  Sem {sem}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              className="btn btn-primary"
              type="submit"
              disabled={saving || !hasChanges}
            >
              {saving ? 'Saving...' : 'Save for all students'}
            </button>
            {hasChanges && (
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => {
                  setSemester(profile.semester);
                  setClassName(profile.className);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>
    </>
  );
}
