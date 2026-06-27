import React, { useContext, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Text, TextInput, Divider, SegmentedButtons } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import {
  SCHOOL_NAME,
  PRIMARY_COLOR,
  SECONDARY_COLOR,
  ACCENT_COLOR,
  PRIMARY_LIGHT,
  TEXT_PRIMARY,
  TEXT_SECONDARY,
  BACKGROUND_COLOR,
  ERROR_COLOR,
  SUCCESS_COLOR,
} from '../../config/school';

// ─────────────────── helpers ────────────────────────────
function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const METRIC_META: Record<string, { icon: string; bg: string; color: string }> = {
  totalStudents:  { icon: 'school-outline',           bg: '#EEF3FF', color: '#1A2B5E' },
  totalTeachers:  { icon: 'account-tie-outline',       bg: '#E8F5E9', color: '#2E7D32' },
  totalClasses:   { icon: 'google-classroom',          bg: '#FFF8E1', color: '#E65100' },
  totalSubjects:  { icon: 'book-open-variant',         bg: '#EDE7F6', color: '#4527A0' },
  totalHomework:  { icon: 'note-edit-outline',         bg: '#E3F2FD', color: '#1565C0' },
  attendanceToday:{ icon: 'calendar-check-outline',    bg: '#E8F5E9', color: '#2E7D32' },
};

function metricLabel(key: string): string {
  const map: Record<string, string> = {
    totalStudents:   'Students',
    totalTeachers:   'Teachers',
    totalClasses:    'Classes',
    totalSubjects:   'Subjects',
    totalHomework:   'Homework',
    attendanceToday: 'Attendance',
  };
  return map[key] ?? key.replace(/([A-Z])/g, ' $1').trim();
}

// ─────────────────── Reusable sheet modal ────────────────
function SheetModal({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} onPress={onClose} activeOpacity={1} />
      <View style={styles.sheet}>
        {/* drag handle */}
        <View style={styles.dragHandle} />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.sheetClose}>
            <Icon name="close" size={20} color={TEXT_SECONDARY} />
          </TouchableOpacity>
        </View>
        <Divider />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.sheetBody}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─────────────────── Dropdown helper ─────────────────────
function Dropdown({
  label,
  value,
  placeholder,
  options,
  onSelect,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: { id: number | string; label: string; sub?: string }[];
  onSelect: (id: any) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.formLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.dropdownTrigger, open && { borderColor: PRIMARY_COLOR }]}
        onPress={() => setOpen(o => !o)}
        activeOpacity={0.8}
      >
        <Text style={value ? styles.dropdownValue : styles.dropdownPlaceholder} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={TEXT_SECONDARY} />
      </TouchableOpacity>
      {open && (
        <View style={styles.dropdownList}>
          {options.map(opt => (
            <TouchableOpacity
              key={opt.id}
              style={styles.dropdownItem}
              onPress={() => {
                onSelect(opt.id);
                setOpen(false);
              }}
            >
              <Text style={styles.dropdownItemText}>{opt.label}</Text>
              {opt.sub && <Text style={styles.dropdownItemSub}>{opt.sub}</Text>}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ─────────────────── Main Component ──────────────────────
export default function DashboardScreen() {
  const { user, signOut } = useContext(AuthContext);
  const queryClient = useQueryClient();

  // Modal visibility
  const [userModal,         setUserModal]         = useState(false);
  const [classModal,        setClassModal]        = useState(false);
  const [subjectModal,      setSubjectModal]      = useState(false);
  const [enrollModal,       setEnrollModal]       = useState(false);
  const [teacherClassModal, setTeacherClassModal] = useState(false);
  const [studentsModal,     setStudentsModal]     = useState(false);
  const [viewClassId,       setViewClassId]       = useState<number | null>(null);

  // Form states
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [role,      setRole]      = useState<'teacher' | 'student' | 'admin'>('student');
  const [adminTeacherId, setAdminTeacherId] = useState<number | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [phone,     setPhone]     = useState('');
  const [address,   setAddress]   = useState('');

  const [classNameVal,   setClassNameVal]   = useState('');
  const [classSection,   setClassSection]   = useState('');
  const [subjectName,    setSubjectName]    = useState('');
  const [selectedClassId,setSelectedClassId]= useState<number | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [enrollClassId,  setEnrollClassId]  = useState<number | null>(null);
  const [teacherClassName,    setTeacherClassName]    = useState('');
  const [teacherClassSection, setTeacherClassSection] = useState('');

  // Queries
  const { data: metricsData, isLoading: isMetricsLoading } = useQuery({
    queryKey: ['dashboardMetrics'],
    queryFn: async () => {
      const r = await api.get('/dashboard/metrics');
      return r.data.metrics;
    },
  });

  const { data: lookupData } = useQuery({
    queryKey: ['adminLookupLists'],
    queryFn: async () => (await api.get('/admin/lists')).data,
    enabled: user?.role === 'admin',
  });

  const { data: myClasses, refetch: refetchMyClasses } = useQuery({
    queryKey: ['myClasses'],
    queryFn: async () => (await api.get('/teacher/classes')).data,
    enabled: user?.role === 'teacher',
  });

  const { data: classStudents } = useQuery({
    queryKey: ['classStudents', viewClassId],
    queryFn: async () => (await api.get(`/teacher/classes/${viewClassId}/students`)).data,
    enabled: !!viewClassId && studentsModal,
  });

  // Mutations
  const createUserMutation = useMutation({
    mutationFn: (data: any) => api.post('/admin/users', data),
    onSuccess: () => {
      Alert.alert('✓ Success', 'User created successfully.');
      setUserModal(false);
      queryClient.invalidateQueries({ queryKey: ['adminLookupLists'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardMetrics'] });
      setEmail(''); setPassword(''); setFirstName(''); setLastName(''); setPhone(''); setAddress('');
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed to create user'),
  });

  const createClassMutation = useMutation({
    mutationFn: (data: any) => api.post('/admin/classes', data),
    onSuccess: () => {
      Alert.alert('✓ Success', 'Class created successfully.');
      setClassModal(false);
      queryClient.invalidateQueries({ queryKey: ['adminLookupLists'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardMetrics'] });
      setClassNameVal(''); setClassSection(''); setAdminTeacherId(null);
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed to create class'),
  });

  const createSubjectMutation = useMutation({
    mutationFn: (data: any) => api.post('/admin/subjects', data),
    onSuccess: () => {
      Alert.alert('✓ Success', 'Subject created successfully.');
      setSubjectModal(false);
      queryClient.invalidateQueries({ queryKey: ['adminLookupLists'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardMetrics'] });
      setSubjectName(''); setSelectedClassId(null);
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed'),
  });

  const enrollStudentMutation = useMutation({
    mutationFn: (data: any) => api.post('/admin/enroll', data),
    onSuccess: () => {
      Alert.alert('✓ Success', 'Student enrolled successfully.');
      setEnrollModal(false);
      setSelectedStudentId(null); setEnrollClassId(null);
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed'),
  });

  const createTeacherClassMutation = useMutation({
    mutationFn: (data: any) => api.post('/teacher/classes', data),
    onSuccess: () => {
      Alert.alert('✓ Success', 'Class created! Students can now register.');
      setTeacherClassModal(false);
      setTeacherClassName(''); setTeacherClassSection('');
      refetchMyClasses();
      queryClient.invalidateQueries({ queryKey: ['dashboardMetrics'] });
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed'),
  });

  if (isMetricsLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
      </View>
    );
  }

  const welcomeName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : user?.email.split('@')[0] ?? 'User';

  const initials = getInitials(welcomeName);

  const roleLabelMap: Record<string, string> = {
    admin:   'Administrator',
    teacher: 'Teacher',
    student: 'Student',
  };

  // Admin quick actions
  const quickActions = [
    { label: 'Add Class',       icon: 'google-classroom',   bg: '#EEF3FF', color: PRIMARY_COLOR,   onPress: () => setClassModal(true) },
    { label: 'Add Subject',     icon: 'book-open-variant',  bg: '#EDE7F6', color: '#4527A0',        onPress: () => setSubjectModal(true) },
    { label: 'Add User',        icon: 'account-plus',       bg: '#E3F2FD', color: '#1565C0',        onPress: () => setUserModal(true) },
    { label: 'Enroll Student',  icon: 'school',             bg: '#E8F5E9', color: '#2E7D32',        onPress: () => setEnrollModal(true) },
  ];

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HEADER BANNER ── */}
        <View style={styles.banner}>
          <View style={styles.bannerInner}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.bannerText}>
              <Text style={styles.greeting}>Hello, {welcomeName}</Text>
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>{roleLabelMap[user?.role ?? ''] ?? user?.role}</Text>
              </View>
            </View>
          </View>
          <Text style={styles.schoolTagline}>{SCHOOL_NAME}</Text>
        </View>

        {/* ── METRICS ── */}
        {metricsData && (
          <>
            <Text style={styles.sectionTitle}>Overview</Text>
            <View style={styles.metricsGrid}>
              {Object.entries(metricsData).map(([key, value]) => {
                if (key === 'childName') return null;
                const meta = METRIC_META[key] ?? { icon: 'chart-bar', bg: '#F5F5F5', color: '#555' };
                return (
                  <View key={key} style={[styles.metricCard, { backgroundColor: meta.bg }]}>
                    <View style={[styles.metricIconWrap, { backgroundColor: meta.color + '18' }]}>
                      <Icon name={meta.icon} size={20} color={meta.color} />
                    </View>
                    <Text style={[styles.metricValue, { color: meta.color }]}>{String(value)}</Text>
                    <Text style={styles.metricLabel}>{metricLabel(key)}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* ── STUDENT CLASS INFO ── */}
        {user?.role === 'student' && user?.enrolledClass && (
          <View style={styles.classInfoCard}>
            <Icon name="google-classroom" size={22} color={PRIMARY_COLOR} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.classInfoTitle}>
                {user.enrolledClass.name} {user.enrolledClass.section}
              </Text>
              <Text style={styles.classInfoSub}>
                Your enrolled class · shared with parents
              </Text>
            </View>
            <View style={styles.classBadge}>
              <Text style={styles.classBadgeText}>MY CLASS</Text>
            </View>
          </View>
        )}

        {/* ── TEACHER: CLASSES ── */}
        {user?.role === 'teacher' && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>My Classes</Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setTeacherClassModal(true)}
              >
                <Icon name="plus" size={14} color="#FFFFFF" />
                <Text style={styles.addBtnText}>New Class</Text>
              </TouchableOpacity>
            </View>
            {(myClasses || []).length === 0 ? (
              <View style={styles.emptyCard}>
                <Icon name="google-classroom" size={36} color="#C8D0E0" />
                <Text style={styles.emptyText}>No classes yet. Create one to get started.</Text>
              </View>
            ) : (
              (myClasses || []).map((cls: any) => (
                <View key={cls.id} style={styles.classRow}>
                  <View style={styles.classRowLeft}>
                    <View style={styles.classRowBadge}>
                      <Text style={styles.classRowBadgeText}>
                        {cls.name} {cls.section}
                      </Text>
                    </View>
                    <Text style={styles.classRowStudentCount}>
                      {cls.student_count || 0} students
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.viewStudentsBtn}
                    onPress={() => {
                      setViewClassId(cls.id);
                      setStudentsModal(true);
                    }}
                  >
                    <Text style={styles.viewStudentsBtnText}>Students</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {/* ── ADMIN: QUICK ACTIONS ── */}
        {user?.role === 'admin' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionsGrid}>
              {quickActions.map(action => (
                <TouchableOpacity
                  key={action.label}
                  style={[styles.actionTile, { backgroundColor: action.bg }]}
                  onPress={action.onPress}
                  activeOpacity={0.8}
                >
                  <View style={[styles.actionIconCircle, { backgroundColor: action.color + '20' }]}>
                    <Icon name={action.icon} size={22} color={action.color} />
                  </View>
                  <Text style={[styles.actionLabel, { color: action.color }]}>{action.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Sign out */}
        <TouchableOpacity style={styles.signOutRow} onPress={signOut}>
          <Icon name="logout-variant" size={16} color={ERROR_COLOR} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ═══════════ MODALS ═══════════ */}

      {/* Create User */}
      <SheetModal visible={userModal} onClose={() => setUserModal(false)} title="Create User Account">
        <Text style={styles.formLabel}>Role</Text>
        <SegmentedButtons
          value={role}
          onValueChange={(val: any) => setRole(val)}
          buttons={[
            { value: 'student', label: 'Student' },
            { value: 'teacher', label: 'Teacher' },
            { value: 'admin',   label: 'Admin'   },
          ]}
          style={{ marginBottom: 16 }}
        />
        <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <FormInput label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <View style={styles.nameRow}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <FormInput label="First Name" value={firstName} onChangeText={setFirstName} />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <FormInput label="Last Name" value={lastName} onChangeText={setLastName} />
          </View>
        </View>
        <FormInput label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <FormInput label="Address" value={address} onChangeText={setAddress} multiline numberOfLines={2} />
        <SubmitButton
          label="Create Account"
          loading={createUserMutation.isPending}
          onPress={() => createUserMutation.mutate({ email, password, role, firstName, lastName, phone, address })}
        />
      </SheetModal>

      {/* Create Class (Admin) */}
      <SheetModal visible={classModal} onClose={() => setClassModal(false)} title="Create New Class">
        <FormInput label="Class Name (e.g. 10th)" value={classNameVal} onChangeText={setClassNameVal} />
        <FormInput label="Section (e.g. B)" value={classSection} onChangeText={setClassSection} autoCapitalize="characters" />
        <Dropdown
          label="Assign Teacher"
          value={
            adminTeacherId
              ? (lookupData?.teachers?.find((t: any) => t.id === adminTeacherId)?.first_name ?? '') +
                ' ' +
                (lookupData?.teachers?.find((t: any) => t.id === adminTeacherId)?.last_name ?? '')
              : ''
          }
          placeholder="Select teacher"
          options={(lookupData?.teachers ?? []).map((t: any) => ({
            id: t.id,
            label: `${t.first_name} ${t.last_name}`,
          }))}
          onSelect={setAdminTeacherId}
        />
        <SubmitButton
          label="Create Class"
          loading={createClassMutation.isPending}
          disabled={!adminTeacherId || createClassMutation.isPending}
          onPress={() => createClassMutation.mutate({ name: classNameVal, section: classSection, teacherId: adminTeacherId })}
        />
      </SheetModal>

      {/* Create Subject */}
      <SheetModal visible={subjectModal} onClose={() => setSubjectModal(false)} title="Create Subject">
        <FormInput label="Subject Name (e.g. Science)" value={subjectName} onChangeText={setSubjectName} />
        <Dropdown
          label="Class"
          value={
            selectedClassId
              ? (lookupData?.classes?.find((c: any) => c.id === selectedClassId)?.name ?? '') +
                ' ' +
                (lookupData?.classes?.find((c: any) => c.id === selectedClassId)?.section ?? '')
              : ''
          }
          placeholder="Select class"
          options={(lookupData?.classes ?? []).map((c: any) => ({
            id: c.id,
            label: `${c.name} ${c.section}`,
          }))}
          onSelect={setSelectedClassId}
        />
        <SubmitButton
          label="Create Subject"
          loading={createSubjectMutation.isPending}
          disabled={!selectedClassId || createSubjectMutation.isPending}
          onPress={() => createSubjectMutation.mutate({ name: subjectName, classId: selectedClassId })}
        />
      </SheetModal>

      {/* Enroll Student */}
      <SheetModal visible={enrollModal} onClose={() => setEnrollModal(false)} title="Enroll Student">
        <Dropdown
          label="Student"
          value={
            selectedStudentId
              ? (lookupData?.students?.find((s: any) => s.id === selectedStudentId)?.first_name ?? '') +
                ' ' +
                (lookupData?.students?.find((s: any) => s.id === selectedStudentId)?.last_name ?? '')
              : ''
          }
          placeholder="Select student"
          options={(lookupData?.students ?? []).map((s: any) => ({
            id: s.id,
            label: `${s.first_name} ${s.last_name}`,
            sub: s.email,
          }))}
          onSelect={setSelectedStudentId}
        />
        <Dropdown
          label="Class"
          value={
            enrollClassId
              ? (lookupData?.classes?.find((c: any) => c.id === enrollClassId)?.name ?? '') +
                ' ' +
                (lookupData?.classes?.find((c: any) => c.id === enrollClassId)?.section ?? '')
              : ''
          }
          placeholder="Select class"
          options={(lookupData?.classes ?? []).map((c: any) => ({
            id: c.id,
            label: `${c.name} ${c.section}`,
          }))}
          onSelect={setEnrollClassId}
        />
        <SubmitButton
          label="Enroll Student"
          loading={enrollStudentMutation.isPending}
          disabled={!selectedStudentId || !enrollClassId || enrollStudentMutation.isPending}
          onPress={() => enrollStudentMutation.mutate({ studentId: selectedStudentId, classId: enrollClassId })}
        />
      </SheetModal>

      {/* Teacher: Create Class */}
      <SheetModal visible={teacherClassModal} onClose={() => setTeacherClassModal(false)} title="Create Your Class">
        <Text style={styles.sheetHint}>
          Once created, students can register and select this class.
        </Text>
        <FormInput label="Class Name (e.g. 10th)" value={teacherClassName} onChangeText={setTeacherClassName} />
        <FormInput label="Section (e.g. B)" value={teacherClassSection} onChangeText={setTeacherClassSection} autoCapitalize="characters" />
        <SubmitButton
          label="Create Class"
          loading={createTeacherClassMutation.isPending}
          onPress={() => createTeacherClassMutation.mutate({ name: teacherClassName, section: teacherClassSection })}
        />
      </SheetModal>

      {/* Students List */}
      <SheetModal visible={studentsModal} onClose={() => setStudentsModal(false)} title="Students in Class">
        {(classStudents || []).length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="account-group-outline" size={48} color="#C8D0E0" />
            <Text style={styles.emptyText}>No students registered yet.</Text>
          </View>
        ) : (
          (classStudents || []).map((s: any) => (
            <View key={s.id} style={styles.studentRow}>
              <View style={styles.studentAvatar}>
                <Text style={styles.studentAvatarText}>
                  {getInitials(`${s.first_name ?? ''} ${s.last_name ?? ''}`)}
                </Text>
              </View>
              <View>
                <Text style={styles.studentName}>{s.first_name} {s.last_name}</Text>
                <Text style={styles.studentEmail}>{s.email}</Text>
              </View>
            </View>
          ))
        )}
      </SheetModal>
    </View>
  );
}

// ── Tiny reusable sub-components ─────────────────────────
function FormInput({ label, ...props }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.formLabel}>{label}</Text>
      <TextInput
        {...props}
        mode="outlined"
        style={styles.formInput}
        outlineStyle={styles.formInputOutline}
      />
    </View>
  );
}

function SubmitButton({ label, loading, disabled, onPress }: any) {
  return (
    <TouchableOpacity
      style={[styles.submitBtn, (disabled || loading) && styles.submitBtnDisabled]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" size={18} />
      ) : (
        <Text style={styles.submitBtnText}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

// ─────────────────── Styles ───────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: BACKGROUND_COLOR,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 32 },

  // Banner
  banner: {
    backgroundColor: PRIMARY_COLOR,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
  },
  bannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  bannerText: { flex: 1 },
  greeting: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  rolePill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  roleText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  schoolTagline: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    letterSpacing: 0.3,
  },

  // Metrics
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_SECONDARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    gap: 10,
  },
  metricCard: {
    width: '30%',
    borderRadius: 14,
    padding: 14,
    alignItems: 'flex-start',
    flexGrow: 1,
  },
  metricIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 11,
    color: TEXT_SECONDARY,
    fontWeight: '500',
  },

  // Class info card (student)
  classInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 14,
    padding: 16,
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  classInfoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 3,
  },
  classInfoSub: {
    fontSize: 12,
    color: TEXT_SECONDARY,
  },
  classBadge: {
    backgroundColor: PRIMARY_LIGHT,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  classBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: PRIMARY_COLOR,
    letterSpacing: 0.8,
  },

  // Section
  section: {
    marginHorizontal: 20,
    marginTop: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 24,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // Teacher class rows
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  classRowLeft: { flex: 1 },
  classRowBadge: {
    alignSelf: 'flex-start',
    backgroundColor: PRIMARY_LIGHT,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 4,
  },
  classRowBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: PRIMARY_COLOR,
  },
  classRowStudentCount: {
    fontSize: 12,
    color: TEXT_SECONDARY,
  },
  viewStudentsBtn: {
    borderWidth: 1.5,
    borderColor: PRIMARY_COLOR,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  viewStudentsBtnText: {
    color: PRIMARY_COLOR,
    fontSize: 12,
    fontWeight: '700',
  },

  // Admin quick actions
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  actionTile: {
    width: '47%',
    borderRadius: 14,
    padding: 16,
    flexGrow: 1,
    alignItems: 'flex-start',
  },
  actionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Sign out
  signOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 32,
    marginBottom: 8,
  },
  signOutText: {
    color: ERROR_COLOR,
    fontSize: 14,
    fontWeight: '600',
  },

  // Empty states
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 28,
    alignItems: 'center',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyText: {
    marginTop: 12,
    color: TEXT_SECONDARY,
    fontSize: 13,
    textAlign: 'center',
  },

  // Sheet modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    minHeight: 300,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  dragHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#D0D8E8',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  sheetClose: {
    padding: 4,
  },
  sheetBody: {
    padding: 20,
    paddingBottom: 40,
  },
  sheetHint: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    marginBottom: 16,
    lineHeight: 19,
  },

  // Form elements
  formLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_SECONDARY,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: '#FFFFFF',
    fontSize: 15,
  },
  formInputOutline: {
    borderRadius: 10,
    borderColor: '#C8D0E0',
  },
  nameRow: {
    flexDirection: 'row',
  },
  submitBtn: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  submitBtnDisabled: {
    backgroundColor: '#A0AFCC',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // Dropdown
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    padding: 13,
    backgroundColor: '#FAFBFD',
  },
  dropdownValue: {
    flex: 1,
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: '500',
  },
  dropdownPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: '#9BA8C0',
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    backgroundColor: '#FAFBFD',
    marginTop: 4,
    maxHeight: 180,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
  },
  dropdownItemText: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: '500',
  },
  dropdownItemSub: {
    fontSize: 11,
    color: '#9BA8C0',
    marginTop: 1,
  },

  // Students list
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BACKGROUND_COLOR,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PRIMARY_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  studentAvatarText: {
    color: PRIMARY_COLOR,
    fontWeight: '700',
    fontSize: 14,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  studentEmail: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    marginTop: 1,
  },
});
