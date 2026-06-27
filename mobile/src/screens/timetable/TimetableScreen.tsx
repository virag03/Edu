import React, { useContext, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
} from 'react-native';
import { Text, TextInput } from 'react-native-paper';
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
} from '../../config/school';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Gives each subject a consistent pastel background */
const SUBJECT_COLORS = [
  { bg: '#EEF3FF', border: '#1A2B5E', text: '#1A2B5E' },
  { bg: '#EDE7F6', border: '#4527A0', text: '#4527A0' },
  { bg: '#E3F2FD', border: '#1565C0', text: '#1565C0' },
  { bg: '#E8F5E9', border: '#2E7D32', text: '#2E7D32' },
  { bg: '#FFF8E1', border: '#E65100', text: '#E65100' },
  { bg: '#FBE9E7', border: '#BF360C', text: '#BF360C' },
];
function subjectTheme(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xFFFF;
  return SUBJECT_COLORS[h % SUBJECT_COLORS.length];
}

export default function TimetableScreen() {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();

  const [selectedDay, setSelectedDay] = useState('Monday');
  const [createModalVisible, setCreateModalVisible] = useState(false);

  const [classId,     setClassId]     = useState<number | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [teacherId,   setTeacherId]   = useState<number | null>(null);
  const [dayOfWeek,   setDayOfWeek]   = useState('Monday');
  const [startTime,   setStartTime]   = useState('09:00');
  const [endTime,     setEndTime]     = useState('10:00');
  const [showClassDropdown,   setShowClassDropdown]   = useState(false);
  const [showTeacherDropdown, setShowTeacherDropdown] = useState(false);

  const { data: timetable, isLoading } = useQuery({
    queryKey: ['timetable'],
    queryFn: async () => (await api.get('/timetable')).data,
  });

  const listsEndpoint = user?.role === 'admin' ? '/admin/lists' : '/teacher/lists';
  const { data: lookupData } = useQuery({
    queryKey: ['timetableLookupLists', user?.role],
    queryFn: async () => (await api.get(listsEndpoint)).data,
    enabled: user?.role === 'admin' || user?.role === 'teacher',
  });

  const selectedClass = lookupData?.classes?.find((c: any) => Number(c.id) === Number(classId));

  const filteredTimetable = useMemo(
    () => (timetable || []).filter((item: any) => item.day_of_week === selectedDay),
    [timetable, selectedDay],
  );

  const createTimetableMutation = useMutation({
    mutationFn: (data: any) => {
      if (user?.role === 'teacher') return api.post('/teacher/timetable', data);
      return api.post('/admin/timetable', data);
    },
    onSuccess: () => {
      Alert.alert('✓ Added', 'Timetable slot added successfully!');
      setCreateModalVisible(false);
      queryClient.invalidateQueries({ queryKey: ['timetable'] });
      setSelectedDay(dayOfWeek);
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed'),
  });

  const openCreateModal = () => {
    setClassId(null); setSubjectName(''); setDayOfWeek(selectedDay);
    setStartTime('09:00'); setEndTime('10:00');
    setShowClassDropdown(false); setShowTeacherDropdown(false);
    setCreateModalVisible(true);
  };

  const canSubmit = classId && subjectName.trim() && dayOfWeek && startTime && endTime &&
    (user?.role !== 'admin' || teacherId);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Day selector pills */}
      <View style={styles.daySelectorWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayScroll}>
          {WEEKDAYS.map(d => {
            const active = selectedDay === d;
            return (
              <TouchableOpacity
                key={d}
                style={[styles.dayPill, active && styles.dayPillActive]}
                onPress={() => setSelectedDay(d)}
                activeOpacity={0.8}
              >
                <Text style={[styles.dayPillText, active && styles.dayPillTextActive]}>
                  {d.slice(0, 3)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredTimetable}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="calendar-blank-outline" size={56} color="#C8D0E0" />
            <Text style={styles.emptyTitle}>No Classes on {selectedDay}</Text>
            <Text style={styles.emptySubtitle}>Add a slot to build the timetable.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const theme = subjectTheme(item.subject_name ?? '');
          return (
            <View style={styles.slotCard}>
              {/* Time column */}
              <View style={styles.timeCol}>
                <View style={[styles.timeLine, { backgroundColor: theme.border }]} />
                <View style={styles.timeTextWrap}>
                  <Text style={[styles.timeText, { color: theme.border }]}>
                    {String(item.start_time).substring(0, 5)}
                  </Text>
                  <Text style={styles.timeSep}>–</Text>
                  <Text style={[styles.timeText, { color: theme.border }]}>
                    {String(item.end_time).substring(0, 5)}
                  </Text>
                </View>
              </View>

              {/* Info column */}
              <View style={[styles.infoCol, { backgroundColor: theme.bg }]}>
                <Text style={[styles.slotSubject, { color: theme.text }]}>{item.subject_name}</Text>
                <Text style={styles.slotClass}>
                  {item.class_name} {item.class_section}
                </Text>
                {item.teacher_name && (
                  <View style={styles.teacherRow}>
                    <Icon name="account-outline" size={12} color={TEXT_SECONDARY} />
                    <Text style={styles.slotTeacher}> {item.teacher_name}</Text>
                  </View>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* FAB */}
      {(user?.role === 'admin' || user?.role === 'teacher') && (
        <TouchableOpacity style={styles.fab} onPress={openCreateModal} activeOpacity={0.88}>
          <Icon name="calendar-plus" size={20} color="#FFFFFF" />
          <Text style={styles.fabLabel}>Add Slot</Text>
        </TouchableOpacity>
      )}

      {/* ── Create Modal ── */}
      <Modal visible={createModalVisible} animationType="slide" onRequestClose={() => setCreateModalVisible(false)}>
        <ScrollView
          style={styles.modalRoot}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
              <Icon name="close" size={22} color={TEXT_SECONDARY} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Timetable Slot</Text>
            <View style={{ width: 22 }} />
          </View>

          {/* Class */}
          <Text style={styles.fieldLabel}>Class *</Text>
          <TouchableOpacity
            style={[styles.selector, classId && { borderColor: PRIMARY_COLOR }]}
            onPress={() => setShowClassDropdown(v => !v)}
          >
            <Text style={classId ? styles.selectorValue : styles.selectorPlaceholder}>
              {selectedClass ? `${selectedClass.name} ${selectedClass.section}` : 'Select class'}
            </Text>
            <Icon name={showClassDropdown ? 'chevron-up' : 'chevron-down'} size={18} color={TEXT_SECONDARY} />
          </TouchableOpacity>
          {showClassDropdown && (
            <View style={styles.dropdownList}>
              {(lookupData?.classes || []).map((cls: any) => (
                <TouchableOpacity
                  key={cls.id}
                  style={styles.dropdownItem}
                  onPress={() => { setClassId(Number(cls.id)); setShowClassDropdown(false); }}
                >
                  <Text style={styles.dropdownItemText}>{cls.name} {cls.section}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Subject */}
          <Text style={styles.fieldLabel}>Subject Name *</Text>
          <TextInput
            label="e.g. Mathematics"
            value={subjectName}
            onChangeText={setSubjectName}
            mode="outlined"
            style={styles.input}
            outlineStyle={styles.inputOutline}
          />

          {/* Teacher (admin only) */}
          {user?.role === 'admin' && (
            <>
              <Text style={styles.fieldLabel}>Teacher *</Text>
              <TouchableOpacity
                style={[styles.selector, teacherId && { borderColor: PRIMARY_COLOR }]}
                onPress={() => setShowTeacherDropdown(v => !v)}
              >
                <Text style={teacherId ? styles.selectorValue : styles.selectorPlaceholder}>
                  {teacherId
                    ? `${lookupData?.teachers?.find((t: any) => Number(t.id) === teacherId)?.first_name ?? ''} ${lookupData?.teachers?.find((t: any) => Number(t.id) === teacherId)?.last_name ?? ''}`
                    : 'Select teacher'}
                </Text>
                <Icon name={showTeacherDropdown ? 'chevron-up' : 'chevron-down'} size={18} color={TEXT_SECONDARY} />
              </TouchableOpacity>
              {showTeacherDropdown && (
                <View style={styles.dropdownList}>
                  {(lookupData?.teachers || []).map((t: any) => (
                    <TouchableOpacity
                      key={t.id}
                      style={styles.dropdownItem}
                      onPress={() => { setTeacherId(Number(t.id)); setShowTeacherDropdown(false); }}
                    >
                      <Text style={styles.dropdownItemText}>{t.first_name} {t.last_name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}

          {/* Day of week */}
          <Text style={styles.fieldLabel}>Day of Week *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {WEEKDAYS.map(d => (
              <TouchableOpacity
                key={d}
                style={[styles.dayPill, dayOfWeek === d && styles.dayPillActive, { marginRight: 8 }]}
                onPress={() => setDayOfWeek(d)}
              >
                <Text style={[styles.dayPillText, dayOfWeek === d && styles.dayPillTextActive]}>
                  {d.slice(0, 3)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Times */}
          <View style={styles.timeRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.fieldLabel}>Start Time *</Text>
              <TextInput
                label="09:00"
                value={startTime}
                onChangeText={setStartTime}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.fieldLabel}>End Time *</Text>
              <TextInput
                label="10:00"
                value={endTime}
                onChangeText={setEndTime}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, (!canSubmit || createTimetableMutation.isPending) && styles.submitBtnDisabled]}
            onPress={() =>
              createTimetableMutation.mutate({
                classId,
                subjectName: subjectName.trim(),
                dayOfWeek,
                teacherId: user?.role === 'admin' ? teacherId : user?.id,
                startTime,
                endTime,
              })
            }
            disabled={!canSubmit || createTimetableMutation.isPending}
          >
            {createTimetableMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size={18} />
            ) : (
              <Text style={styles.submitBtnText}>Create Slot</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BACKGROUND_COLOR },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: BACKGROUND_COLOR },

  // Day selector
  daySelectorWrap: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  dayScroll: { paddingHorizontal: 12, gap: 8 },
  dayPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F2F8',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dayPillActive: {
    backgroundColor: PRIMARY_COLOR,
    borderColor: PRIMARY_COLOR,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  dayPillText:       { fontSize: 13, fontWeight: '600', color: TEXT_SECONDARY },
  dayPillTextActive: { color: '#FFFFFF' },

  // List
  listContent: { padding: 16, paddingBottom: 100 },
  emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 32 },
  emptyTitle:     { fontSize: 16, fontWeight: '700', color: TEXT_PRIMARY, marginTop: 16, marginBottom: 6 },
  emptySubtitle:  { fontSize: 13, color: TEXT_SECONDARY, textAlign: 'center' },

  // Slot card
  slotCard: {
    flexDirection: 'row',
    marginBottom: 10,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  timeCol: {
    width: 68,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  timeLine: {
    width: 2,
    flex: 1,
    borderRadius: 1,
    position: 'absolute',
    top: 14,
    bottom: 14,
    left: '50%',
    marginLeft: -1,
  },
  timeTextWrap: {
    alignItems: 'center',
    zIndex: 1,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
  timeSep: {
    fontSize: 10,
    color: '#9BA8C0',
    lineHeight: 14,
  },
  infoCol: {
    flex: 1,
    padding: 14,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  slotSubject: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  slotClass: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    marginBottom: 4,
  },
  teacherRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  slotTeacher: {
    fontSize: 11,
    color: TEXT_SECONDARY,
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingVertical: 13,
    gap: 8,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabLabel: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  // Modal
  modalRoot:    { flex: 1, backgroundColor: '#FFFFFF' },
  modalContent: { padding: 20, paddingBottom: 48 },
  modalHeader:  {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: TEXT_PRIMARY },
  fieldLabel: {
    fontSize: 11, fontWeight: '700', color: TEXT_SECONDARY,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6, marginTop: 4,
  },
  input:        { backgroundColor: '#FFFFFF', marginBottom: 16, fontSize: 15 },
  inputOutline: { borderRadius: 10, borderColor: '#C8D0E0' },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    padding: 13,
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
    marginBottom: 16,
    maxHeight: 160,
    overflow: 'hidden',
  },
  dropdownItem:     { paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: '#EEF1F8' },
  dropdownItemText: { fontSize: 14, color: TEXT_PRIMARY, fontWeight: '500' },
  timeRow:          { flexDirection: 'row' },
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
  submitBtnDisabled: { backgroundColor: '#A0AFCC', shadowOpacity: 0, elevation: 0 },
  submitBtnText:     { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
