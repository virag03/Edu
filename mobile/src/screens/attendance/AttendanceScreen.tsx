import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Text, SegmentedButtons, TextInput } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import {
  PRIMARY_COLOR,
  PRIMARY_LIGHT,
  TEXT_PRIMARY,
  TEXT_SECONDARY,
  BACKGROUND_COLOR,
  ERROR_COLOR,
  SUCCESS_COLOR,
} from '../../config/school';

export default function AttendanceScreen() {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();

  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showClassDropdown, setShowClassDropdown] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState<{ [studentId: number]: 'present' | 'absent' }>({});

  const { data: lookupData } = useQuery({
    queryKey: ['attendanceLookupLists'],
    queryFn: async () => (await api.get('/teacher/lists')).data,
    enabled: user?.role === 'teacher',
  });

  const { data: studentRecords, isLoading: isClassLoading } = useQuery({
    queryKey: ['classAttendance', selectedClassId, selectedDate],
    queryFn: async () => (await api.get(`/attendance/class/${selectedClassId}?date=${selectedDate}`)).data,
    enabled: !!selectedClassId && user?.role === 'teacher',
  });

  const { data: myAttendance, isLoading: isMyAttendanceLoading } = useQuery({
    queryKey: ['myAttendance'],
    queryFn: async () => (await api.get('/attendance')).data,
    enabled: user?.role === 'student',
  });

  useEffect(() => {
    if (studentRecords) {
      const initial: { [studentId: number]: 'present' | 'absent' } = {};
      studentRecords.forEach((student: any) => {
        initial[student.student_id] = student.attendance_status || 'present';
      });
      setAttendanceRecords(initial);
    }
  }, [studentRecords]);

  const recordAttendanceMutation = useMutation({
    mutationFn: (data: any) => api.post('/attendance', data),
    onSuccess: () => {
      Alert.alert('✓ Saved', 'Attendance recorded successfully!');
      queryClient.invalidateQueries({ queryKey: ['classAttendance', selectedClassId, selectedDate] });
      queryClient.invalidateQueries({ queryKey: ['dashboardMetrics'] });
      setSelectedClassId(null);
      setSelectedDate(new Date().toISOString().split('T')[0]);
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save attendance');
    },
  });

  const handleStatusChange = (studentId: number, status: 'present' | 'absent') => {
    setAttendanceRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = () => {
    if (!selectedClassId) return;
    const records = Object.entries(attendanceRecords).map(([studentId, status]) => ({
      studentId: parseInt(studentId),
      status,
    }));
    recordAttendanceMutation.mutate({ classId: selectedClassId, date: selectedDate, records });
  };

  // ── STUDENT VIEW ─────────────────────────────────────
  if (user?.role === 'student') {
    if (isMyAttendanceLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        </View>
      );
    }

    const logs = myAttendance || [];
    const total   = logs.length;
    const present = logs.filter((l: any) => l.status === 'present').length;
    const absent  = logs.filter((l: any) => l.status === 'absent').length;
    const rate    = total > 0 ? Math.round((present / total) * 100) : 100;

    const rateColor =
      rate >= 85 ? SUCCESS_COLOR :
      rate >= 70 ? '#E65100' :
      ERROR_COLOR;

    return (
      <View style={[styles.container]}>
        {/* Stats Header */}
        <View style={styles.statsHeader}>
          {/* Circular-style rate */}
          <View style={styles.rateCircle}>
            <Text style={[styles.rateNumber, { color: rateColor }]}>{rate}%</Text>
            <Text style={styles.rateLabel}>Attendance</Text>
          </View>

          <View style={styles.statBoxes}>
            <View style={[styles.statBox, { borderLeftColor: SUCCESS_COLOR }]}>
              <Text style={[styles.statBoxValue, { color: SUCCESS_COLOR }]}>{present}</Text>
              <Text style={styles.statBoxLabel}>Present</Text>
            </View>
            <View style={[styles.statBox, { borderLeftColor: ERROR_COLOR }]}>
              <Text style={[styles.statBoxValue, { color: ERROR_COLOR }]}>{absent}</Text>
              <Text style={styles.statBoxLabel}>Absent</Text>
            </View>
            <View style={[styles.statBox, { borderLeftColor: '#9BA8C0' }]}>
              <Text style={[styles.statBoxValue, { color: '#9BA8C0' }]}>{total}</Text>
              <Text style={styles.statBoxLabel}>Total</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Attendance History</Text>

        <FlatList
          data={logs}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="clipboard-check-outline" size={56} color="#C8D0E0" />
              <Text style={styles.emptyTitle}>No Records Yet</Text>
              <Text style={styles.emptySubtitle}>Your attendance history will appear here.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isPresent = item.status === 'present';
            return (
              <View style={styles.logCard}>
                <View style={styles.logDateCol}>
                  <Text style={styles.logDay}>
                    {new Date(item.date).toLocaleDateString('en-IN', { day: '2-digit' })}
                  </Text>
                  <Text style={styles.logMonth}>
                    {new Date(item.date).toLocaleDateString('en-IN', { month: 'short' })}
                  </Text>
                </View>
                <View style={styles.logInfo}>
                  <Text style={styles.logClass}>
                    {item.class_name} {item.class_section}
                  </Text>
                  <Text style={styles.logDateFull}>
                    {new Date(item.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: isPresent ? '#E8F5E9' : '#FEF2F2' },
                ]}>
                  <Text style={[
                    styles.statusBadgeText,
                    { color: isPresent ? SUCCESS_COLOR : ERROR_COLOR },
                  ]}>
                    {isPresent ? 'P' : 'A'}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      </View>
    );
  }

  // ── TEACHER VIEW ──────────────────────────────────────
  const selectedClassObj = lookupData?.classes?.find((c: any) => c.id === selectedClassId);
  const presentCount = selectedClassId
    ? Object.values(attendanceRecords).filter(v => v === 'present').length
    : 0;
  const totalStudents = studentRecords?.length ?? 0;

  return (
    <View style={styles.container}>
      {/* Setup card */}
      <View style={styles.setupCard}>
        <Text style={styles.setupCardTitle}>Mark Attendance</Text>

        {/* Class selector */}
        <Text style={styles.fieldLabel}>Class</Text>
        <TouchableOpacity
          style={[styles.selector, selectedClassId && { borderColor: PRIMARY_COLOR }]}
          onPress={() => setShowClassDropdown(v => !v)}
        >
          <Text style={selectedClassObj ? styles.selectorValue : styles.selectorPlaceholder}>
            {selectedClassObj
              ? `${selectedClassObj.name} ${selectedClassObj.section}`
              : 'Select a class'}
          </Text>
          <Icon name={showClassDropdown ? 'chevron-up' : 'chevron-down'} size={18} color={TEXT_SECONDARY} />
        </TouchableOpacity>
        {showClassDropdown && (
          <View style={styles.dropdownList}>
            {(lookupData?.classes || []).map((cls: any) => (
              <TouchableOpacity
                key={cls.id}
                style={styles.dropdownItem}
                onPress={() => { setSelectedClassId(cls.id); setShowClassDropdown(false); }}
              >
                <Text style={styles.dropdownItemText}>{cls.name} – {cls.section}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.fieldLabel}>Date</Text>
        <TextInput
          value={selectedDate}
          onChangeText={setSelectedDate}
          mode="outlined"
          placeholder="YYYY-MM-DD"
          style={styles.dateInput}
          outlineStyle={styles.dateInputOutline}
          left={<TextInput.Icon icon="calendar" color={PRIMARY_COLOR} />}
        />
      </View>

      {selectedClassId ? (
        <View style={{ flex: 1 }}>
          {/* Summary bar */}
          {totalStudents > 0 && (
            <View style={styles.summaryBar}>
              <Text style={styles.summaryText}>
                {presentCount} / {totalStudents} Present
              </Text>
              <View style={styles.summaryTrack}>
                <View
                  style={[
                    styles.summaryFill,
                    {
                      width: `${totalStudents > 0 ? (presentCount / totalStudents) * 100 : 0}%`,
                      backgroundColor:
                        presentCount / totalStudents >= 0.85 ? SUCCESS_COLOR :
                        presentCount / totalStudents >= 0.7  ? '#E65100' : ERROR_COLOR,
                    },
                  ]}
                />
              </View>
            </View>
          )}

          {isClassLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={PRIMARY_COLOR} />
            </View>
          ) : (
            <FlatList
              data={studentRecords}
              keyExtractor={(item) => item.student_id.toString()}
              contentContainerStyle={[styles.listContent, { paddingBottom: 100 }]}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Icon name="account-group-outline" size={56} color="#C8D0E0" />
                  <Text style={styles.emptyTitle}>No Students</Text>
                  <Text style={styles.emptySubtitle}>No students enrolled in this class.</Text>
                </View>
              }
              renderItem={({ item }) => {
                const status = attendanceRecords[item.student_id] ?? 'present';
                const isPresent = status === 'present';
                return (
                  <View style={styles.studentCard}>
                    {/* Avatar */}
                    <View style={styles.studentAvatar}>
                      <Text style={styles.studentAvatarText}>
                        {(item.student_first_name?.[0] ?? '') + (item.student_last_name?.[0] ?? '')}
                      </Text>
                    </View>
                    {/* Info */}
                    <View style={styles.studentInfo}>
                      <Text style={styles.studentName}>
                        {item.student_first_name} {item.student_last_name}
                      </Text>
                      <Text style={styles.studentEmail}>{item.student_email}</Text>
                    </View>
                    {/* Toggle */}
                    <View style={styles.toggleRow}>
                      <TouchableOpacity
                        style={[styles.toggleBtn, isPresent && styles.toggleBtnPresent]}
                        onPress={() => handleStatusChange(item.student_id, 'present')}
                      >
                        <Text style={[styles.toggleBtnText, isPresent && { color: '#FFFFFF' }]}>P</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.toggleBtn, !isPresent && styles.toggleBtnAbsent]}
                        onPress={() => handleStatusChange(item.student_id, 'absent')}
                      >
                        <Text style={[styles.toggleBtnText, !isPresent && { color: '#FFFFFF' }]}>A</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {studentRecords && studentRecords.length > 0 && (
            <TouchableOpacity
              style={[styles.saveBtn, recordAttendanceMutation.isPending && styles.saveBtnDisabled]}
              onPress={handleSaveAttendance}
              disabled={recordAttendanceMutation.isPending}
            >
              {recordAttendanceMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" size={18} />
              ) : (
                <>
                  <Icon name="content-save-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save Attendance</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.teacherEmpty}>
          <Icon name="google-classroom" size={64} color="#C8D0E0" />
          <Text style={styles.emptyTitle}>Select a Class</Text>
          <Text style={styles.emptySubtitle}>Choose a class above to start marking attendance.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BACKGROUND_COLOR },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: BACKGROUND_COLOR },

  // Student stats header
  statsHeader: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  rateCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 5,
    borderColor: '#EEF1F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  rateNumber: { fontSize: 20, fontWeight: '800' },
  rateLabel:  { fontSize: 9, color: TEXT_SECONDARY, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  statBoxes:  { flex: 1, gap: 6 },
  statBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: BACKGROUND_COLOR,
    borderRadius: 8,
    borderLeftWidth: 3,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statBoxValue: { fontSize: 18, fontWeight: '800' },
  statBoxLabel: { fontSize: 11, color: TEXT_SECONDARY, fontWeight: '500' },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_SECONDARY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
  },
  listContent: { padding: 16, paddingTop: 4 },

  // Log card (student)
  logCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  logDateCol: {
    width: 44,
    alignItems: 'center',
    marginRight: 12,
  },
  logDay:   { fontSize: 20, fontWeight: '800', color: TEXT_PRIMARY, lineHeight: 24 },
  logMonth: { fontSize: 10, color: TEXT_SECONDARY, fontWeight: '600', textTransform: 'uppercase' },
  logInfo:  { flex: 1 },
  logClass: { fontSize: 13, fontWeight: '600', color: TEXT_PRIMARY, marginBottom: 2 },
  logDateFull: { fontSize: 10, color: TEXT_SECONDARY },
  statusBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeText: { fontSize: 14, fontWeight: '800' },

  // Teacher setup card
  setupCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  setupCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 11, fontWeight: '700', color: TEXT_SECONDARY,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6, marginTop: 4,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FAFBFD',
    marginBottom: 4,
  },
  selectorValue:       { flex: 1, fontSize: 14, color: TEXT_PRIMARY, fontWeight: '500' },
  selectorPlaceholder: { flex: 1, fontSize: 14, color: '#9BA8C0' },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    backgroundColor: '#FAFBFD',
    marginBottom: 8,
    maxHeight: 140,
    overflow: 'hidden',
  },
  dropdownItem:     { paddingVertical: 11, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: '#EEF1F8' },
  dropdownItemText: { fontSize: 14, color: TEXT_PRIMARY, fontWeight: '500' },
  dateInput:        { backgroundColor: '#FFFFFF', fontSize: 15, marginTop: 2 },
  dateInputOutline: { borderRadius: 10, borderColor: '#C8D0E0' },

  // Summary bar
  summaryBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
  },
  summaryText:  { fontSize: 13, fontWeight: '700', color: TEXT_PRIMARY, marginBottom: 8 },
  summaryTrack: { height: 6, backgroundColor: '#EEF1F8', borderRadius: 3, overflow: 'hidden' },
  summaryFill:  { height: '100%', borderRadius: 3 },

  // Student card (teacher view)
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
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
  studentAvatarText: { color: PRIMARY_COLOR, fontSize: 14, fontWeight: '700' },
  studentInfo:       { flex: 1 },
  studentName:       { fontSize: 14, fontWeight: '600', color: TEXT_PRIMARY, marginBottom: 2 },
  studentEmail:      { fontSize: 11, color: TEXT_SECONDARY },
  toggleRow:         { flexDirection: 'row', gap: 6 },
  toggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F2F8',
    borderWidth: 1.5,
    borderColor: '#C8D0E0',
  },
  toggleBtnPresent: { backgroundColor: SUCCESS_COLOR, borderColor: SUCCESS_COLOR },
  toggleBtnAbsent:  { backgroundColor: ERROR_COLOR,   borderColor: ERROR_COLOR },
  toggleBtnText:    { fontSize: 13, fontWeight: '800', color: TEXT_SECONDARY },

  // Save button
  saveBtn: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 14,
    paddingVertical: 15,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveBtnDisabled: { backgroundColor: '#A0AFCC', shadowOpacity: 0, elevation: 0 },
  saveBtnText:     { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

  // Empty
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 32 },
  teacherEmpty:   { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyTitle:     { fontSize: 16, fontWeight: '700', color: TEXT_PRIMARY, marginTop: 16, marginBottom: 6 },
  emptySubtitle:  { fontSize: 13, color: TEXT_SECONDARY, textAlign: 'center', lineHeight: 19 },
});
