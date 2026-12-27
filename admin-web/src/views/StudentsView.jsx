import { useState } from 'react';
import {
  addAllowlistEntry,
  deleteAllowlistEntry,
  updateMemberRole,
  updateMemberStatus,
} from '../api/adminApi.js';
import { PlusIcon, SearchIcon } from '../components/Icons.jsx';

export function StudentsView({
  profile,
  members,
  allowlist,
  onReload,
  onNotify,
}) {
  const [mode, setMode] = useState('members');
  const [query, setQuery] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [adding, setAdding] = useState(false);

  const q = query.trim().toLowerCase();

  const filteredMembers = members.filter(
    (m) =>
      !q ||
      m.fullName.toLowerCase().includes(q) ||
      m.rollNumber.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q),
  );

  const filteredAllowlist = allowlist.filter(
    (a) =>
      !q ||
      (a.full_name ?? '').toLowerCase().includes(q) ||
      a.roll_number.toLowerCase().includes(q),
  );

  async function handleAddAllowlist(e) {
    e.preventDefault();
    if (!rollNumber.trim() || !fullName.trim() || adding) return;
    setAdding(true);
    try {
      await addAllowlistEntry({
        classId: profile.classId,
        rollNumber,
        fullName,
        email,
      });
      setRollNumber('');
      setFullName('');
      setEmail('');
      await onReload();
      onNotify('success', `Added ${rollNumber.trim()} to the class allowlist.`);
    } catch (err) {
      onNotify('error', err.message || 'Could not add student to allowlist.');
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleStatus(m) {
    const nextStatus = m.status === 'suspended' ? 'approved' : 'suspended';
    try {
      await updateMemberStatus({
        classId: profile.classId,
        userId: m.userId,
        status: nextStatus,
      });
      await onReload();
      onNotify('success', `${m.fullName} is now ${nextStatus}.`);
    } catch (err) {
      onNotify('error', err.message || 'Failed to update member status.');
    }
  }

  async function handleToggleRole(m) {
    const nextRole = m.role === 'admin' ? 'student' : 'admin';
    try {
      await updateMemberRole({
        classId: profile.classId,
        userId: m.userId,
        role: nextRole,
      });
      await onReload();
      onNotify('success', `${m.fullName} role set to ${nextRole}.`);
    } catch (err) {
      onNotify('error', err.message || 'Failed to update member role.');
    }
  }

  async function handleRemoveAllowlist(entry) {
    if (
      !window.confirm(
        `Remove ${entry.full_name || entry.roll_number} (${entry.roll_number}) from the allowlist?`,
      )
    ) {
      return;
    }
    try {
      await deleteAllowlistEntry(entry.id);
      await onReload();
      onNotify('success', `Removed ${entry.roll_number} from allowlist.`);
    } catch (err) {
      onNotify('error', err.message || 'Could not remove allowlist entry.');
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'members'}
            className={`seg-btn ${mode === 'members' ? 'active' : ''}`}
            onClick={() => setMode('members')}
          >
            Registered ({members.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'allowlist'}
            className={`seg-btn ${mode === 'allowlist' ? 'active' : ''}`}
            onClick={() => setMode('allowlist')}
          >
            Allowlist ({allowlist.length})
          </button>
        </div>

        <div className="search-wrap">
          <span className="search-icon" aria-hidden="true">
            <SearchIcon />
          </span>
          <input
            type="search"
            className="input search-input"
            placeholder="Search name or register no..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {mode === 'allowlist' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Add approved student</h2>
              <p className="card-subtitle">
                New signups are verified against register number and name.
              </p>
            </div>
          </div>
          <form className="form-row" onSubmit={handleAddAllowlist}>
            <div className="field">
              <label htmlFor="roll-input">Register number</label>
              <input
                id="roll-input"
                className="input mono"
                required
                placeholder="732725104064"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="name-input">Full name</label>
              <input
                id="name-input"
                className="input"
                required
                placeholder="STUDENT FULL NAME"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="email-input">Email (optional)</label>
              <input
                id="email-input"
                className="input"
                type="email"
                placeholder="student@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <button className="btn btn-primary" type="submit" disabled={adding}>
                <PlusIcon />
                {adding ? 'Adding...' : 'Add student'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        {mode === 'members' ? (
          filteredMembers.length === 0 ? (
            <div className="empty-state">No registered members match.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Register No</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => {
                    const isSelf = m.userId === profile.id;
                    return (
                      <tr key={m.userId}>
                        <td className="mono">{m.rollNumber}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {m.fullName}
                            {isSelf ? ' (You)' : ''}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {m.email}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${m.role === 'admin' ? 'badge-amber' : 'badge-neutral'}`}
                          >
                            {m.role}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${m.status === 'approved' ? 'badge-green' : 'badge-red'}`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td>
                          {!isSelf && (
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleToggleRole(m)}
                              >
                                {m.role === 'admin'
                                  ? 'Make student'
                                  : 'Make admin'}
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${m.status === 'suspended' ? 'btn-secondary' : 'btn-danger'}`}
                                onClick={() => handleToggleStatus(m)}
                              >
                                {m.status === 'suspended'
                                  ? 'Approve'
                                  : 'Suspend'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredAllowlist.length === 0 ? (
          <div className="empty-state">No allowlist entries match.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Register No</th>
                  <th>Full Name</th>
                  <th>Role</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAllowlist.map((entry) => (
                  <tr key={entry.id}>
                    <td className="mono">{entry.roll_number}</td>
                    <td style={{ fontWeight: 600 }}>
                      {entry.full_name || '—'}
                    </td>
                    <td>
                      <span className="badge badge-neutral">{entry.role}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemoveAllowlist(entry)}
                        >
                          Remove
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
