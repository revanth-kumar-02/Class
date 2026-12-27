class AdminSubject {
  const AdminSubject({
    required this.id,
    required this.classId,
    required this.semester,
    required this.name,
    required this.isActive,
  });

  final String id;
  final String classId;
  final int semester;
  final String name;
  final bool isActive;

  factory AdminSubject.fromJson(Map<String, dynamic> json) {
    return AdminSubject(
      id: json['id'] as String,
      classId: json['class_id'] as String,
      semester: (json['semester'] as num).toInt(),
      name: json['name'] as String,
      isActive: (json['is_active'] as bool?) ?? true,
    );
  }
}

class AdminAllowlistEntry {
  const AdminAllowlistEntry({
    required this.id,
    required this.classId,
    required this.rollNumber,
    required this.fullName,
    this.email,
    required this.role,
  });

  final String id;
  final String classId;
  final String rollNumber;
  final String fullName;
  final String? email;
  final String role;

  factory AdminAllowlistEntry.fromJson(Map<String, dynamic> json) {
    return AdminAllowlistEntry(
      id: json['id'] as String,
      classId: json['class_id'] as String,
      rollNumber: json['roll_number'] as String,
      fullName: (json['full_name'] as String?) ?? '—',
      email: json['email'] as String?,
      role: (json['role'] as String?) ?? 'student',
    );
  }
}

class AdminMember {
  const AdminMember({
    required this.userId,
    required this.fullName,
    required this.email,
    required this.rollNumber,
    required this.role,
    required this.status,
  });

  final String userId;
  final String fullName;
  final String email;
  final String rollNumber;
  final String role;
  final String status;

  bool get isSuspended => status == 'suspended';
  bool get isAdmin => role == 'admin';
}

class AdminExpiredAssignment {
  const AdminExpiredAssignment({
    required this.id,
    required this.title,
    required this.subject,
    required this.deadline,
    required this.status,
  });

  final String id;
  final String title;
  final String subject;
  final DateTime deadline;
  final String status;

  factory AdminExpiredAssignment.fromJson(Map<String, dynamic> json) {
    return AdminExpiredAssignment(
      id: json['id'] as String,
      title: json['title'] as String,
      subject: json['subject'] as String,
      deadline: DateTime.parse(json['deadline'] as String),
      status: (json['status'] as String?) ?? 'expired',
    );
  }
}
