import { useState } from 'react';
import {
  deleteAssignment,
  extendAssignmentDeadline,
} from '../api/adminApi.js';

function defaultNewDate() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().split('T')[0];
}

export function ExpiredView({ expired, onReload, onNotify }) {
  const [dates, setDates] = useState({});

  async function handleReactivate(item) {
    const nextDeadline = dates[item.id] || defaultNewDate();
    try {
      await extendAssignmentDeadline({ id: item.id, deadline: nextDeadline });
      await onReload();
      onNotify(
        'success',
        `Reactivated "${item.title}" with new deadline ${nextDeadline}.`,
      );
    } catch (err) {
      onNotify('error', err.message || 'Could not extend deadline.');
    }
  }

  async function handleDelete(item) {
    if (
      !window.confirm(
        `Permanently delete "${item.title}"? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await deleteAssignment(item.id);
      await onReload();
      onNotify('success', `Deleted "${item.title}".`);
    } catch (err) {
      onNotify('error', err.message || 'Could not delete assignment.');
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Expired assignments ({expired.length})</h2>
          <p className="card-subtitle">
            Extend a deadline to restore visibility for students, or delete
            permanently before the 7-day cleanup job runs.
          </p>
        </div>
      </div>

      {expired.length === 0 ? (
        <div className="empty-state">
          No expired or past-deadline assignments right now.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Subject</th>
                <th>Original due</th>
                <th>New deadline</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expired.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 600 }}>{item.title}</td>
                  <td>
                    <span className="badge badge-neutral">{item.subject}</span>
                  </td>
                  <td className="mono">{item.deadline}</td>
                  <td>
                    <input
                      type="date"
                      className="input mono"
                      style={{ height: 32, width: 155 }}
                      value={dates[item.id] || defaultNewDate()}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) =>
                        setDates((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                    />
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleReactivate(item)}
                      >
                        Reactivate
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(item)}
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
  );
}
