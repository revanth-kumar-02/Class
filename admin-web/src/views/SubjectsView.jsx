import { useState } from 'react';
import { addSubject, deleteSubject, toggleSubject } from '../api/adminApi.js';
import { PlusIcon } from '../components/Icons.jsx';

export function SubjectsView({
  profile,
  subjects,
  onReload,
  onNotify,
}) {
  const [name, setName] = useState('');
  const [semester, setSemester] = useState(profile.semester);
  const [filterSem, setFilterSem] = useState('all');
  const [adding, setAdding] = useState(false);

  const visibleSubjects =
    filterSem === 'all'
      ? subjects
      : subjects.filter((s) => String(s.semester) === filterSem);

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim() || adding) return;
    setAdding(true);
    try {
      await addSubject({
        classId: profile.classId,
        semester: Number(semester),
        name,
      });
      setName('');
      await onReload();
      onNotify('success', `Added "${name.trim()}" to Semester ${semester}.`);
    } catch (err) {
      onNotify('error', err.message || 'Could not add subject.');
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(subject) {
    try {
      await toggleSubject({ id: subject.id, isActive: !subject.is_active });
      await onReload();
    } catch (err) {
      onNotify('error', err.message || 'Could not update subject status.');
    }
  }

  async function handleDelete(subject) {
    if (!window.confirm(`Delete subject "${subject.name}"?`)) return;
    try {
      await deleteSubject(subject.id);
      await onReload();
      onNotify('success', `Deleted "${subject.name}".`);
    } catch (err) {
      onNotify('error', err.message || 'Could not delete subject.');
    }
  }

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Add subject</h2>
            <p className="card-subtitle">
              Subjects appear in assignment and notes dropdowns for the selected
              semester.
            </p>
          </div>
        </div>
        <form className="form-row" onSubmit={handleAdd}>
          <div className="field">
            <label htmlFor="subject-name">Subject name</label>
            <input
              id="subject-name"
              className="input"
              type="text"
              required
              placeholder="e.g. Operating Systems"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field" style={{ maxWidth: 180 }}>
            <label htmlFor="subject-sem">Semester</label>
            <select
              id="subject-sem"
              className="select"
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button className="btn btn-primary" type="submit" disabled={adding}>
              <PlusIcon />
              {adding ? 'Adding...' : 'Add subject'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Subjects ({visibleSubjects.length})</h2>
          </div>
          <select
            aria-label="Filter by semester"
            className="select"
            style={{ width: 170 }}
            value={filterSem}
            onChange={(e) => setFilterSem(e.target.value)}
          >
            <option value="all">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>
        </div>

        {visibleSubjects.length === 0 ? (
          <div className="empty-state">No subjects found for this filter.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Semester</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleSubjects.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td className="mono">Sem {s.semester}</td>
                    <td>
                      <span
                        className={`badge ${s.is_active ? 'badge-green' : 'badge-neutral'}`}
                      >
                        {s.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggle(s)}
                        >
                          {s.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(s)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
