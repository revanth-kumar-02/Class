import 'package:acadex/core/constants/app_constants.dart';
import 'package:acadex/core/theme/app_theme.dart';
import 'package:acadex/core/widgets/class_components.dart';
import 'package:acadex/features/admin/data/admin_repository.dart';
import 'package:acadex/features/admin/model/admin_models.dart';
import 'package:acadex/features/admin/viewmodel/admin_providers.dart';
import 'package:acadex/features/assignments/viewmodel/assignments_view_model.dart';
import 'package:acadex/features/auth/model/student_profile.dart';
import 'package:acadex/features/auth/viewmodel/auth_view_model.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

class AdminDashboardScreen extends ConsumerStatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  ConsumerState<AdminDashboardScreen> createState() =>
      _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends ConsumerState<AdminDashboardScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(authViewModelProvider).value;
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final borderColor = isDark ? const Color(0xFF2D3831) : AppTheme.border;
    final titleColor = theme.colorScheme.onSurface;
    final secondaryColor = isDark
        ? const Color(0xFF9EABA2)
        : AppTheme.textSecondary;

    if (profile == null || profile.role != 'admin') {
      return Scaffold(
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClassBackButton(onPressed: () => context.pop()),
                const Expanded(
                  child: Center(
                    child: Text(
                      'Admin access is required to view this page.',
                      textAlign: TextAlign.center,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
              child: Row(
                children: [
                  ClassBackButton(onPressed: () => context.pop()),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Admin Dashboard',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: titleColor,
                          ),
                        ),
                        Text(
                          '${profile.className} · Semester ${profile.semester}',
                          style: TextStyle(
                            fontSize: 13,
                            color: secondaryColor,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Container(
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: borderColor)),
              ),
              child: TabBar(
                controller: _tabController,
                labelColor: AppTheme.forestDark,
                unselectedLabelColor: secondaryColor,
                indicatorColor: AppTheme.forestDark,
                tabs: const [
                  Tab(text: 'Class'),
                  Tab(text: 'Subjects'),
                  Tab(text: 'Students'),
                  Tab(text: 'Expired'),
                ],
              ),
            ),
            Expanded(
              child: TabBarView(
                controller: _tabController,
                children: [
                  _ClassSettingsTab(profile: profile),
                  _SubjectsTab(profile: profile),
                  _StudentsTab(profile: profile),
                  _ExpiredAssignmentsTab(profile: profile),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ClassSettingsTab extends ConsumerStatefulWidget {
  const _ClassSettingsTab({required this.profile});
  final StudentProfile profile;

  @override
  ConsumerState<_ClassSettingsTab> createState() => _ClassSettingsTabState();
}

class _ClassSettingsTabState extends ConsumerState<_ClassSettingsTab> {
  late int _selectedSemester;
  late final TextEditingController _nameController;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _selectedSemester = widget.profile.semester;
    _nameController = TextEditingController(text: widget.profile.className);
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  Future<void> _saveClassSettings() async {
    if (_isSaving) return;
    setState(() => _isSaving = true);
    try {
      await ref
          .read(adminRepositoryProvider)
          .updateClassDetails(
            classId: widget.profile.classId,
            semester: _selectedSemester,
            name: _nameController.text,
          );
      await ref.read(authViewModelProvider.notifier).refreshProfile();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Class updated to Semester $_selectedSemester for all students.',
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final cardColor = theme.colorScheme.surface;
    final borderColor = isDark ? const Color(0xFF2D3831) : AppTheme.border;
    final secondaryColor = isDark
        ? const Color(0xFF9EABA2)
        : AppTheme.textSecondary;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: cardColor,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: borderColor),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Class semester & name',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 4),
                Text(
                  'Changing the semester updates it for every student in this class.',
                  style: TextStyle(fontSize: 13, color: secondaryColor),
                ),
                const SizedBox(height: 16),
                ClassLabeledField(
                  label: 'Class Name',
                  hint: 'e.g. 2nd Year CSE',
                  controller: _nameController,
                ),
                const SizedBox(height: 16),
                const Text(
                  'Semester',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (var sem = 1; sem <= 8; sem++)
                      ChoiceChip(
                        label: Text('Sem $sem'),
                        selected: _selectedSemester == sem,
                        selectedColor: AppTheme.softSage,
                        onSelected: (_) =>
                            setState(() => _selectedSemester = sem),
                      ),
                  ],
                ),
                const SizedBox(height: 18),
                FilledButton(
                  onPressed: _isSaving ? null : _saveClassSettings,
                  child: _isSaving
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Save for All Students'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          const Text(
            'Quick actions',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),
          Material(
            color: cardColor,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: BorderSide(color: borderColor),
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.campaign_outlined),
                  title: const Text('Post Announcement'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push(AppConstants.postAnnouncementRoute),
                ),
                Divider(height: 1, color: borderColor),
                ListTile(
                  leading: const Icon(Icons.assignment_add),
                  title: const Text('Create Assignment'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push(AppConstants.createAssignmentRoute),
                ),
                Divider(height: 1, color: borderColor),
                ListTile(
                  leading: const Icon(Icons.upload_file_outlined),
                  title: const Text('Upload Notes'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push(AppConstants.uploadNotesRoute),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SubjectsTab extends ConsumerWidget {
  const _SubjectsTab({required this.profile});
  final StudentProfile profile;

  Future<void> _showAddSubjectDialog(
    BuildContext context,
    WidgetRef ref,
  ) async {
    final nameCtrl = TextEditingController();
    int semester = profile.semester;
    final added = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: const Text('Add Subject'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: nameCtrl,
                autofocus: true,
                decoration: const InputDecoration(
                  labelText: 'Subject name',
                  hintText: 'e.g. Data Structures',
                ),
              ),
              const SizedBox(height: 14),
              DropdownButtonFormField<int>(
                initialValue: semester,
                decoration: const InputDecoration(labelText: 'Semester'),
                items: [
                  for (var s = 1; s <= 8; s++)
                    DropdownMenuItem(value: s, child: Text('Semester $s')),
                ],
                onChanged: (v) {
                  if (v != null) setDialogState(() => semester = v);
                },
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () async {
                final text = nameCtrl.text.trim();
                if (text.isEmpty) return;
                await ref
                    .read(adminRepositoryProvider)
                    .addSubject(
                      classId: profile.classId,
                      semester: semester,
                      name: text,
                    );
                if (dialogContext.mounted) {
                  Navigator.of(dialogContext).pop(true);
                }
              },
              child: const Text('Add'),
            ),
          ],
        ),
      ),
    );
    nameCtrl.dispose();
    if (added == true) {
      ref.invalidate(adminSubjectsProvider);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final subjectsAsync = ref.watch(adminSubjectsProvider);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final borderColor = isDark ? const Color(0xFF2D3831) : AppTheme.border;

    return subjectsAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(child: Text(e.toString())),
      data: (subjects) => Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${subjects.length} subjects',
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                FilledButton.tonalIcon(
                  onPressed: () => _showAddSubjectDialog(context, ref),
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('Add Subject'),
                ),
              ],
            ),
          ),
          Expanded(
            child: subjects.isEmpty
                ? const Center(child: Text('No subjects added yet.'))
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
                    itemCount: subjects.length,
                    separatorBuilder: (_, _) =>
                        Divider(height: 1, color: borderColor),
                    itemBuilder: (context, index) {
                      final AdminSubject s = subjects[index];
                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(
                          s.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text('Semester ${s.semester}'),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Switch(
                              value: s.isActive,
                              activeThumbColor: Colors.white,
                              activeTrackColor: AppTheme.forestDark,
                              onChanged: (v) async {
                                await ref
                                    .read(adminRepositoryProvider)
                                    .toggleSubject(id: s.id, isActive: v);
                                ref.invalidate(adminSubjectsProvider);
                              },
                            ),
                            IconButton(
                              tooltip: 'Delete subject',
                              icon: const Icon(
                                Icons.delete_outline_rounded,
                                color: Color(0xFFB91C1C),
                              ),
                              onPressed: () async {
                                await ref
                                    .read(adminRepositoryProvider)
                                    .deleteSubject(s.id);
                                ref.invalidate(adminSubjectsProvider);
                              },
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

class _StudentsTab extends ConsumerStatefulWidget {
  const _StudentsTab({required this.profile});
  final StudentProfile profile;

  @override
  ConsumerState<_StudentsTab> createState() => _StudentsTabState();
}

class _StudentsTabState extends ConsumerState<_StudentsTab> {
  bool _showAllowlist = false;
  final _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _showAddAllowlistDialog() async {
    final rollCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final added = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Add to Allowlist'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: rollCtrl,
              autofocus: true,
              decoration: const InputDecoration(labelText: 'Register Number'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(labelText: 'Full Name'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: emailCtrl,
              decoration: const InputDecoration(labelText: 'Email (optional)'),
              keyboardType: TextInputType.emailAddress,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () async {
              if (rollCtrl.text.trim().isEmpty ||
                  nameCtrl.text.trim().isEmpty) {
                return;
              }
              await ref
                  .read(adminRepositoryProvider)
                  .addAllowlistEntry(
                    classId: widget.profile.classId,
                    rollNumber: rollCtrl.text,
                    fullName: nameCtrl.text,
                    email: emailCtrl.text,
                  );
              if (dialogContext.mounted) {
                Navigator.of(dialogContext).pop(true);
              }
            },
            child: const Text('Add'),
          ),
        ],
      ),
    );
    rollCtrl.dispose();
    nameCtrl.dispose();
    emailCtrl.dispose();
    if (added == true) {
      ref.invalidate(adminAllowlistProvider);
    }
  }

  @override
  Widget build(BuildContext context) {
    final query = _searchCtrl.text.trim().toLowerCase();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final borderColor = isDark ? const Color(0xFF2D3831) : AppTheme.border;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 8),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: SegmentedButton<bool>(
                      segments: const [
                        ButtonSegment(value: false, label: Text('Members')),
                        ButtonSegment(value: true, label: Text('Allowlist')),
                      ],
                      selected: {_showAllowlist},
                      onSelectionChanged: (s) =>
                          setState(() => _showAllowlist = s.first),
                    ),
                  ),
                  if (_showAllowlist) ...[
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      tooltip: 'Add student',
                      onPressed: _showAddAllowlistDialog,
                      icon: const Icon(Icons.person_add_alt_1_outlined),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _searchCtrl,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  hintText: 'Search by name or register number',
                  prefixIcon: Icon(Icons.search_rounded),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _showAllowlist
              ? ref
                    .watch(adminAllowlistProvider)
                    .when(
                      loading: () =>
                          const Center(child: CircularProgressIndicator()),
                      error: (e, _) => Center(child: Text(e.toString())),
                      data: (entries) {
                        final filtered = entries
                            .where(
                              (e) =>
                                  query.isEmpty ||
                                  e.fullName.toLowerCase().contains(query) ||
                                  e.rollNumber.toLowerCase().contains(query),
                            )
                            .toList();
                        if (filtered.isEmpty) {
                          return const Center(
                            child: Text('No allowlist entries found.'),
                          );
                        }
                        return ListView.separated(
                          padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
                          itemCount: filtered.length,
                          separatorBuilder: (_, _) =>
                              Divider(height: 1, color: borderColor),
                          itemBuilder: (context, index) {
                            final item = filtered[index];
                            return ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(
                                item.fullName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              subtitle: Text(
                                '${item.rollNumber} · ${item.role}',
                              ),
                              trailing: IconButton(
                                tooltip: 'Remove from allowlist',
                                icon: const Icon(
                                  Icons.delete_outline_rounded,
                                  color: Color(0xFFB91C1C),
                                ),
                                onPressed: () async {
                                  await ref
                                      .read(adminRepositoryProvider)
                                      .deleteAllowlistEntry(item.id);
                                  ref.invalidate(adminAllowlistProvider);
                                },
                              ),
                            );
                          },
                        );
                      },
                    )
              : ref
                    .watch(adminMembersProvider)
                    .when(
                      loading: () =>
                          const Center(child: CircularProgressIndicator()),
                      error: (e, _) => Center(child: Text(e.toString())),
                      data: (members) {
                        final filtered = members
                            .where(
                              (m) =>
                                  query.isEmpty ||
                                  m.fullName.toLowerCase().contains(query) ||
                                  m.rollNumber.toLowerCase().contains(query),
                            )
                            .toList();
                        if (filtered.isEmpty) {
                          return const Center(
                            child: Text('No registered members found.'),
                          );
                        }
                        return ListView.separated(
                          padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
                          itemCount: filtered.length,
                          separatorBuilder: (_, _) =>
                              Divider(height: 1, color: borderColor),
                          itemBuilder: (context, index) {
                            final m = filtered[index];
                            final isSelf = m.userId == widget.profile.id;
                            return ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(
                                '${m.fullName}${isSelf ? ' (You)' : ''}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              subtitle: Text(
                                '${m.rollNumber} · ${m.role} · ${m.status}',
                              ),
                              trailing: isSelf
                                  ? null
                                  : PopupMenuButton<String>(
                                      onSelected: (action) async {
                                        final repo = ref.read(
                                          adminRepositoryProvider,
                                        );
                                        if (action == 'toggle_status') {
                                          await repo.updateMemberStatus(
                                            classId: widget.profile.classId,
                                            userId: m.userId,
                                            status: m.isSuspended
                                                ? 'approved'
                                                : 'suspended',
                                          );
                                        } else if (action == 'toggle_role') {
                                          await repo.updateMemberRole(
                                            classId: widget.profile.classId,
                                            userId: m.userId,
                                            role: m.isAdmin
                                                ? 'student'
                                                : 'admin',
                                          );
                                        }
                                        ref.invalidate(adminMembersProvider);
                                      },
                                      itemBuilder: (_) => [
                                        PopupMenuItem(
                                          value: 'toggle_status',
                                          child: Text(
                                            m.isSuspended
                                                ? 'Approve member'
                                                : 'Suspend member',
                                          ),
                                        ),
                                        PopupMenuItem(
                                          value: 'toggle_role',
                                          child: Text(
                                            m.isAdmin
                                                ? 'Remove admin role'
                                                : 'Make admin',
                                          ),
                                        ),
                                      ],
                                    ),
                            );
                          },
                        );
                      },
                    ),
        ),
      ],
    );
  }
}

class _ExpiredAssignmentsTab extends ConsumerWidget {
  const _ExpiredAssignmentsTab({required this.profile});
  final StudentProfile profile;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final expiredAsync = ref.watch(adminExpiredAssignmentsProvider);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final borderColor = isDark ? const Color(0xFF2D3831) : AppTheme.border;

    return expiredAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(child: Text(e.toString())),
      data: (items) {
        if (items.isEmpty) {
          return const Center(child: Text('No expired assignments.'));
        }
        return ListView.separated(
          padding: const EdgeInsets.all(20),
          itemCount: items.length,
          separatorBuilder: (_, _) => Divider(height: 1, color: borderColor),
          itemBuilder: (context, index) {
            final a = items[index];
            final dateStr =
                '${a.deadline.day}/${a.deadline.month}/${a.deadline.year}';
            return ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                a.title,
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              subtitle: Text('${a.subject} · Due $dateStr'),
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    tooltip: 'Extend deadline',
                    icon: const Icon(Icons.event_repeat_rounded),
                    onPressed: () async {
                      final picked = await showDatePicker(
                        context: context,
                        initialDate: DateTime.now().add(
                          const Duration(days: 3),
                        ),
                        firstDate: DateTime.now(),
                        lastDate: DateTime.now().add(const Duration(days: 365)),
                      );
                      if (picked == null) return;
                      await ref
                          .read(adminRepositoryProvider)
                          .extendAssignmentDeadline(id: a.id, deadline: picked);
                      ref.invalidate(adminExpiredAssignmentsProvider);
                      ref.invalidate(assignmentsViewModelProvider);
                    },
                  ),
                  IconButton(
                    tooltip: 'Delete permanently',
                    icon: const Icon(
                      Icons.delete_outline_rounded,
                      color: Color(0xFFB91C1C),
                    ),
                    onPressed: () async {
                      final ok = await showDialog<bool>(
                        context: context,
                        builder: (dc) => AlertDialog(
                          title: const Text('Delete Assignment?'),
                          content: Text(
                            'Permanently delete "${a.title}"? This cannot be undone.',
                          ),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.of(dc).pop(false),
                              child: const Text('Cancel'),
                            ),
                            FilledButton(
                              onPressed: () => Navigator.of(dc).pop(true),
                              child: const Text('Delete'),
                            ),
                          ],
                        ),
                      );
                      if (ok != true) return;
                      await ref
                          .read(adminRepositoryProvider)
                          .deleteAssignment(a.id);
                      ref.invalidate(adminExpiredAssignmentsProvider);
                    },
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }
}
