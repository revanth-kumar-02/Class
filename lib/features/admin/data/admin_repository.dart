import 'package:acadex/core/config/supabase_config.dart';
import 'package:acadex/core/errors/app_exception.dart';
import 'package:acadex/features/admin/model/admin_models.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class AdminRepository {
  SupabaseClient get _client {
    if (!SupabaseConfig.isConfigured) {
      throw const AppException('Supabase is not configured yet.');
    }
    return Supabase.instance.client;
  }

  Future<void> updateClassDetails({
    required String classId,
    required int semester,
    String? name,
  }) async {
    try {
      final payload = <String, dynamic>{
        'semester': semester,
        'updated_at': DateTime.now().toUtc().toIso8601String(),
      };
      if (name != null && name.trim().isNotEmpty) {
        payload['name'] = name.trim();
      }
      await _client.from('classes').update(payload).eq('id', classId);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<List<AdminSubject>> fetchSubjects(String classId) async {
    if (!SupabaseConfig.isConfigured || classId.isEmpty) return const [];
    try {
      final rows = await _client
          .from('class_subjects')
          .select()
          .eq('class_id', classId)
          .order('semester', ascending: true)
          .order('name', ascending: true);
      return rows.map(AdminSubject.fromJson).toList();
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> addSubject({
    required String classId,
    required int semester,
    required String name,
  }) async {
    try {
      await _client.from('class_subjects').insert({
        'class_id': classId,
        'semester': semester,
        'name': name.trim(),
        'is_active': true,
      });
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> toggleSubject({
    required String id,
    required bool isActive,
  }) async {
    try {
      await _client
          .from('class_subjects')
          .update({'is_active': isActive})
          .eq('id', id);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> deleteSubject(String id) async {
    try {
      await _client.from('class_subjects').delete().eq('id', id);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<List<AdminAllowlistEntry>> fetchAllowlist(String classId) async {
    if (!SupabaseConfig.isConfigured || classId.isEmpty) return const [];
    try {
      final rows = await _client
          .from('class_allowlist')
          .select()
          .eq('class_id', classId)
          .order('roll_number', ascending: true);
      return rows.map(AdminAllowlistEntry.fromJson).toList();
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> addAllowlistEntry({
    required String classId,
    required String rollNumber,
    required String fullName,
    String? email,
    String role = 'student',
  }) async {
    try {
      final trimmedEmail = email?.trim();
      await _client.from('class_allowlist').insert({
        'class_id': classId,
        'roll_number': rollNumber.trim(),
        'full_name': fullName.trim().toUpperCase(),
        'email': (trimmedEmail == null || trimmedEmail.isEmpty)
            ? null
            : trimmedEmail,
        'role': role,
      });
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> deleteAllowlistEntry(String id) async {
    try {
      await _client.from('class_allowlist').delete().eq('id', id);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<List<AdminMember>> fetchMembers(String classId) async {
    if (!SupabaseConfig.isConfigured || classId.isEmpty) return const [];
    try {
      final profiles = await _client
          .from('profiles')
          .select('id, full_name, email, roll_number')
          .eq('class_id', classId)
          .order('roll_number', ascending: true);

      final memberships = await _client
          .from('class_memberships')
          .select('user_id, role, status')
          .eq('class_id', classId);

      final membershipByUser = <String, Map<String, dynamic>>{
        for (final row in memberships) row['user_id'] as String: row,
      };

      return profiles.map((p) {
        final uid = p['id'] as String;
        final m = membershipByUser[uid];
        return AdminMember(
          userId: uid,
          fullName: (p['full_name'] as String?) ?? 'Student',
          email: (p['email'] as String?) ?? '—',
          rollNumber: (p['roll_number'] as String?) ?? '—',
          role: (m?['role'] as String?) ?? 'student',
          status: (m?['status'] as String?) ?? 'approved',
        );
      }).toList();
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> updateMemberStatus({
    required String classId,
    required String userId,
    required String status,
  }) async {
    try {
      await _client
          .from('class_memberships')
          .update({'status': status})
          .eq('class_id', classId)
          .eq('user_id', userId);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> updateMemberRole({
    required String classId,
    required String userId,
    required String role,
  }) async {
    try {
      await _client
          .from('class_memberships')
          .update({'role': role})
          .eq('class_id', classId)
          .eq('user_id', userId);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<List<AdminExpiredAssignment>> fetchExpiredAssignments(
    String classId,
  ) async {
    if (!SupabaseConfig.isConfigured || classId.isEmpty) return const [];
    try {
      final today = DateTime.now().toIso8601String().split('T').first;
      final rows = await _client
          .from('assignments')
          .select('id, title, subject, deadline, status')
          .eq('class_id', classId)
          .or('status.eq.expired,deadline.lt.$today')
          .order('deadline', ascending: false);
      return rows.map(AdminExpiredAssignment.fromJson).toList();
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> extendAssignmentDeadline({
    required String id,
    required DateTime deadline,
  }) async {
    try {
      await _client
          .from('assignments')
          .update({
            'deadline': deadline.toIso8601String().split('T').first,
            'status': 'active',
            'expired_at': null,
            'cleanup_after': null,
          })
          .eq('id', id);
    } catch (e) {
      throw AppException.from(e);
    }
  }

  Future<void> deleteAssignment(String id) async {
    try {
      await _client.from('assignments').delete().eq('id', id);
    } catch (e) {
      throw AppException.from(e);
    }
  }
}

final adminRepositoryProvider = Provider<AdminRepository>((ref) {
  return AdminRepository();
});
