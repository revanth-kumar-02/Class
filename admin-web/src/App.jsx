import { useCallback, useEffect, useState } from 'react';
import {
  fetchAllDashboardData,
  fetchCurrentAdminProfile,
} from './api/adminApi.js';
import {
  BookIcon,
  ClockIcon,
  LayersIcon,
  LogoutIcon,
  MoonIcon,
  OverviewIcon,
  RefreshIcon,
  SunIcon,
  UsersIcon,
} from './components/Icons.jsx';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { ClassView } from './views/ClassView.jsx';
import { ExpiredView } from './views/ExpiredView.jsx';
import { LoginView } from './views/LoginView.jsx';
import { StudentsView } from './views/StudentsView.jsx';
import { SubjectsView } from './views/SubjectsView.jsx';

const NAV_ITEMS = [
  { id: 'class', label: 'Class & Semester', Icon: OverviewIcon },
  { id: 'subjects', label: 'Subjects', Icon: LayersIcon },
  { id: 'students', label: 'Students', Icon: UsersIcon },
  { id: 'expired', label: 'Expired', Icon: ClockIcon },
];

const PAGE_META = {
  class: {
    title: 'Class & Semester',
    desc: 'Update the active semester and class details for every student.',
  },
  subjects: {
    title: 'Subjects',
    desc: 'Manage active subjects for each semester across assignments and notes.',
  },
  students: {
    title: 'Students & Allowlist',
    desc: 'Approve or suspend registered members and maintain the signup allowlist.',
  },
  expired: {
    title: 'Expired Assignments',
    desc: 'Reactivate past-deadline assignments or remove them permanently.',
  },
};

export function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('class_admin_theme') || 'light',
  );
  const [activeTab, setActiveTab] = useState('class');
  const [booting, setBooting] = useState(true);
  const [authError, setAuthError] = useState('');
  const [profile, setProfile] = useState(null);
  const [data, setData] = useState({
    subjects: [],
    allowlist: [],
    members: [],
    expired: [],
  });
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('class_admin_theme', theme);
  }, [theme]);

  const notify = useCallback((type, message) => {
    setNotice({ type, message });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.message === message ? null : curr));
    }, 4200);
  }, []);

  const loadData = useCallback(async (classId) => {
    const result = await fetchAllDashboardData(classId);
    setData(result);
  }, []);

  const loadSessionAndProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setBooting(false);
      return;
    }
    try {
      const p = await fetchCurrentAdminProfile();
      if (!p) {
        setProfile(null);
        setAuthError('');
      } else if (p.role !== 'admin' || p.status !== 'approved') {
        await supabase.auth.signOut();
        setProfile(null);
        setAuthError('This account does not have approved class admin access.');
      } else {
        setProfile(p);
        setAuthError('');
        await loadData(p.classId);
      }
    } catch (err) {
      setAuthError(err.message || 'Unable to verify admin session.');
    } finally {
      setBooting(false);
    }
  }, [loadData]);

  useEffect(() => {
    loadSessionAndProfile();
  }, [loadSessionAndProfile]);

  async function handleRefresh() {
    if (!profile || refreshing) return;
    setRefreshing(true);
    try {
      await loadSessionAndProfile();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSignOut() {
    if (supabase) await supabase.auth.signOut();
    setProfile(null);
    setData({ subjects: [], allowlist: [], members: [], expired: [] });
  }

  if (booting) {
    return (
      <main className="auth-page">
        <div style={{ color: 'var(--ink-secondary)', fontSize: 14 }}>
          Loading Class Admin...
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <LoginView
        initialError={authError}
        onSignedIn={loadSessionAndProfile}
      />
    );
  }

  const meta = PAGE_META[activeTab];
  const counts = {
    subjects: data.subjects.length,
    students: data.members.length,
    expired: data.expired.length,
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <BookIcon />
          </div>
          <div>
            <div className="brand-title">Class</div>
            <div className="brand-sub">Admin Console</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Admin sections">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-btn ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon />
              <span>{label}</span>
              {counts[id] !== undefined && (
                <span className="nav-count">{counts[id]}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="admin-chip">
            <div className="admin-chip-name">{profile.fullName}</div>
            <div className="admin-chip-meta">
              {profile.className} · Sem {profile.semester}
            </div>
          </div>
          <div className="sidebar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? <MoonIcon /> : <SunIcon />}
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSignOut}
              title="Sign out"
            >
              <LogoutIcon />
              Out
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="page-header">
          <div>
            <div className="page-eyebrow">
              {profile.className} · Semester {profile.semester}
            </div>
            <h1 className="page-title">{meta.title}</h1>
            <p className="page-desc">{meta.desc}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshIcon />
            {refreshing ? 'Syncing...' : 'Refresh'}
          </button>
        </header>

        {notice && (
          <div
            className={`banner ${notice.type === 'error' ? 'banner-error' : 'banner-success'}`}
            role="status"
          >
            <span>{notice.message}</span>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'transparent', padding: '0 6px' }}
              onClick={() => setNotice(null)}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {activeTab === 'class' && (
          <ClassView
            profile={profile}
            stats={{
              members: data.members.length,
              allowlist: data.allowlist.length,
              expired: data.expired.length,
            }}
            onSaved={loadSessionAndProfile}
            onNotify={notify}
          />
        )}

        {activeTab === 'subjects' && (
          <SubjectsView
            profile={profile}
            subjects={data.subjects}
            onReload={() => loadData(profile.classId)}
            onNotify={notify}
          />
        )}

        {activeTab === 'students' && (
          <StudentsView
            profile={profile}
            members={data.members}
            allowlist={data.allowlist}
            onReload={() => loadData(profile.classId)}
            onNotify={notify}
          />
        )}

        {activeTab === 'expired' && (
          <ExpiredView
            expired={data.expired}
            onReload={() => loadData(profile.classId)}
            onNotify={notify}
          />
        )}
      </main>
    </div>
  );
}
