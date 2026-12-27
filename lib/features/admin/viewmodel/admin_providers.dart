import 'package:acadex/features/admin/data/admin_repository.dart';
import 'package:acadex/features/admin/model/admin_models.dart';
import 'package:acadex/features/auth/viewmodel/auth_view_model.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final adminSubjectsProvider = FutureProvider.autoDispose<List<AdminSubject>>((
  ref,
) async {
  final classId = ref.watch(authViewModelProvider).value?.classId ?? '';
  if (classId.isEmpty) return const [];
  return ref.read(adminRepositoryProvider).fetchSubjects(classId);
});

final adminAllowlistProvider =
    FutureProvider.autoDispose<List<AdminAllowlistEntry>>((ref) async {
      final classId = ref.watch(authViewModelProvider).value?.classId ?? '';
      if (classId.isEmpty) return const [];
      return ref.read(adminRepositoryProvider).fetchAllowlist(classId);
    });

final adminMembersProvider = FutureProvider.autoDispose<List<AdminMember>>((
  ref,
) async {
  final classId = ref.watch(authViewModelProvider).value?.classId ?? '';
  if (classId.isEmpty) return const [];
  return ref.read(adminRepositoryProvider).fetchMembers(classId);
});

final adminExpiredAssignmentsProvider =
    FutureProvider.autoDispose<List<AdminExpiredAssignment>>((ref) async {
      final classId = ref.watch(authViewModelProvider).value?.classId ?? '';
      if (classId.isEmpty) return const [];
      return ref.read(adminRepositoryProvider).fetchExpiredAssignments(classId);
    });
