import { supabase } from '../lib/supabase.js';

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check SUPABASE_URL and SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export async function fetchCurrentAdminProfile() {
  const client = assertClient();
  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData.user) return null;

  const { data: profile, error: profErr } = await client
    .from('profiles')
    .select('id, class_id, full_name, email, roll_number, classes(id, name, semester)')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profErr) throw profErr;
  if (!profile) return null;

  const { data: membership, error: memErr } = await client
    .from('class_memberships')
    .select('role, status')
    .eq('class_id', profile.class_id)
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (memErr) throw memErr;

  return {
    id: profile.id,
    classId: profile.class_id,
    className: profile.classes?.name ?? '2nd Year CSE',
    semester: profile.classes?.semester ?? 3,
    fullName: profile.full_name,
    email: profile.email,
    rollNumber: profile.roll_number,
    role: membership?.role ?? 'student',
    status: membership?.status ?? 'suspended',
  };
}

export async function fetchAllDashboardData(classId) {
  const client = assertClient();
  const today = new Date().toISOString().split('T')[0];

  const [subjectsRes, allowlistRes, profilesRes, membershipsRes, expiredRes] =
    await Promise.all([
      client
        .from('class_subjects')
        .select('id, class_id, semester, name, is_active')
        .eq('class_id', classId)
        .order('semester', { ascending: true })
        .order('name', { ascending: true }),
      client
        .from('class_allowlist')
        .select('id, class_id, roll_number, full_name, email, role')
        .eq('class_id', classId)
        .order('roll_number', { ascending: true }),
      client
        .from('profiles')
        .select('id, full_name, email, roll_number')
        .eq('class_id', classId)
        .order('roll_number', { ascending: true }),
      client
        .from('class_memberships')
        .select('user_id, role, status')
        .eq('class_id', classId),
      client
        .from('assignments')
        .select('id, title, subject, deadline, status')
        .eq('class_id', classId)
        .or(`status.eq.expired,deadline.lt.${today}`)
        .order('deadline', { ascending: false }),
    ]);

  if (subjectsRes.error) throw subjectsRes.error;
  if (allowlistRes.error) throw allowlistRes.error;
  if (profilesRes.error) throw profilesRes.error;
  if (membershipsRes.error) throw membershipsRes.error;
  if (expiredRes.error) throw expiredRes.error;

  const memByUser = new Map(
    (membershipsRes.data ?? []).map((m) => [m.user_id, m]),
  );

  const members = (profilesRes.data ?? []).map((p) => {
    const m = memByUser.get(p.id);
    return {
      userId: p.id,
      fullName: p.full_name,
      email: p.email,
      rollNumber: p.roll_number,
      role: m?.role ?? 'student',
      status: m?.status ?? 'approved',
    };
  });

  return {
    subjects: subjectsRes.data ?? [],
    allowlist: allowlistRes.data ?? [],
    members,
    expired: expiredRes.data ?? [],
  };
}

export async function updateClassSettings({ classId, semester, name }) {
  const client = assertClient();
  const payload = {
    semester,
    updated_at: new Date().toISOString(),
  };
  if (name && name.trim()) {
    payload.name = name.trim();
  }
  const { error } = await client.from('classes').update(payload).eq('id', classId);
  if (error) throw error;
}

export async function addSubject({ classId, semester, name }) {
  const client = assertClient();
  const { error } = await client.from('class_subjects').insert({
    class_id: classId,
    semester,
    name: name.trim(),
    is_active: true,
  });
  if (error) throw error;
}

export async function toggleSubject({ id, isActive }) {
  const client = assertClient();
  const { error } = await client
    .from('class_subjects')
    .update({ is_active: isActive })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteSubject(id) {
  const client = assertClient();
  const { error } = await client.from('class_subjects').delete().eq('id', id);
  if (error) throw error;
}

export async function addAllowlistEntry({ classId, rollNumber, fullName, email }) {
  const client = assertClient();
  const { error } = await client.from('class_allowlist').insert({
    class_id: classId,
    roll_number: rollNumber.trim(),
    full_name: fullName.trim().toUpperCase(),
    email: email?.trim() ? email.trim() : null,
    role: 'student',
  });
  if (error) throw error;
}

export async function deleteAllowlistEntry(id) {
  const client = assertClient();
  const { error } = await client.from('class_allowlist').delete().eq('id', id);
  if (error) throw error;
}

export async function updateMemberStatus({ classId, userId, status }) {
  const client = assertClient();
  const { error } = await client
    .from('class_memberships')
    .update({ status })
    .eq('class_id', classId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function updateMemberRole({ classId, userId, role }) {
  const client = assertClient();
  const { error } = await client
    .from('class_memberships')
    .update({ role })
    .eq('class_id', classId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function extendAssignmentDeadline({ id, deadline }) {
  const client = assertClient();
  const { error } = await client
    .from('assignments')
    .update({
      deadline,
      status: 'active',
      expired_at: null,
      cleanup_after: null,
    })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteAssignment(id) {
  const client = assertClient();
  const { error } = await client.from('assignments').delete().eq('id', id);
  if (error) throw error;
}
