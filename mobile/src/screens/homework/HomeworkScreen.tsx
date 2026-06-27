import React, { useContext, useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { Text, Chip, TextInput } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import api, { imageUrl } from '../../services/api';
import {
  PRIMARY_COLOR,
  SECONDARY_COLOR,
  ACCENT_COLOR,
  PRIMARY_LIGHT,
  TEXT_PRIMARY,
  TEXT_SECONDARY,
  BACKGROUND_COLOR,
  ERROR_COLOR,
  SUCCESS_COLOR,
  WARNING_COLOR,
} from '../../config/school';

// ── helpers ──────────────────────────────────────────────
function toDateString(daysFromNow = 7) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

function normalizeDateInput(value: string) {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().split('T')[0];
  return '';
}

async function appendImageToFormData(formData: FormData, uri: string) {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    formData.append('image', blob, 'homework.jpg');
  } else {
    formData.append('image', { uri, name: 'homework.jpg', type: 'image/jpeg' } as any);
  }
}

/** Returns days until due — negative means overdue */
function daysUntil(dateStr: string): number {
  const due = new Date(dateStr);
  const now = new Date();
  return Math.ceil((due.getTime() - now.getTime()) / 86_400_000);
}

function dueBadgeStyle(dateStr: string): { bg: string; color: string; label: string } {
  const days = daysUntil(dateStr);
  if (days < 0)  return { bg: '#FEF2F2', color: ERROR_COLOR,   label: 'Overdue' };
  if (days <= 2) return { bg: '#FFF8EC', color: WARNING_COLOR, label: `Due in ${days}d` };
  if (days <= 7) return { bg: '#FFFBE6', color: '#B07D00',     label: `Due in ${days}d` };
  return           { bg: '#F0FFF5', color: SUCCESS_COLOR,      label: new Date(dateStr).toLocaleDateString() };
}

/** Gives each subject a consistent pastel left-border color */
const SUBJECT_COLORS = [
  '#1A2B5E', '#2D4A9E', '#4527A0', '#1565C0', '#00695C',
  '#2E7D32', '#E65100', '#BF360C', '#4E342E', '#37474F',
];
function subjectColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xFFFF;
  return SUBJECT_COLORS[h % SUBJECT_COLORS.length];
}

// ─────────────────────────────────────────────────────────
export default function HomeworkScreen() {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedHomework, setSelectedHomework] = useState<any>(null);

  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState<number | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [showClassDropdown, setShowClassDropdown] = useState(false);

  const { data: homeworkList, isLoading } = useQuery({
    queryKey: ['homework'],
    queryFn: async () => (await api.get('/homework')).data,
  });

  const listsEndpoint = user?.role === 'teacher' ? '/teacher/lists' : '/admin/lists';
  const { data: lookupData } = useQuery({
    queryKey: ['homeworkLists', user?.role],
    queryFn: async () => (await api.get(listsEndpoint)).data,
    enabled: user?.role === 'teacher' || user?.role === 'admin',
  });

  const selectedClass = lookupData?.classes?.find((c: any) => Number(c.id) === Number(classId));

  const openCreateModal = () => {
    setDescription(''); setClassId(null); setSubjectName('');
    setDueDate(toDateString(7)); setImageUri(null);
    setShowClassDropdown(false);
    setCreateModalVisible(true);
  };

  const validationIssues = useMemo(() => {
    const issues: string[] = [];
    if (!description.trim()) issues.push('description');
    if (!classId)             issues.push('class');
    if (!subjectName.trim())  issues.push('subject');
    if (!normalizeDateInput(dueDate)) issues.push('due date');
    if (!imageUri)            issues.push('image');
    return issues;
  }, [description, classId, subjectName, dueDate, imageUri]);

  const createHomeworkMutation = useMutation({
    mutationFn: async () => {
      const normalizedDate = normalizeDateInput(dueDate);
      const formData = new FormData();
      formData.append('description', description.trim());
      formData.append('class_id', String(classId));
      formData.append('subject_name', subjectName.trim());
      formData.append('due_date', normalizedDate);
      formData.append('title', 'Homework');
      if (imageUri) await appendImageToFormData(formData, imageUri);
      return api.post('/homework', formData);
    },
    onSuccess: () => {
      Alert.alert('✓ Posted', 'Homework posted to the class!');
      setCreateModalVisible(false);
      queryClient.invalidateQueries({ queryKey: ['homework'] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to assign homework');
    },
  });

  const pickImage = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Allow photo access to attach homework image.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
    } catch (e: any) {
      Alert.alert('Image error', e.message || 'Could not pick image');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={homeworkList}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="book-open-page-variant-outline" size={56} color="#C8D0E0" />
            <Text style={styles.emptyTitle}>No Homework Yet</Text>
            <Text style={styles.emptySubtitle}>Homework assigned to your class will appear here.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const due = dueBadgeStyle(item.due_date);
          const color = subjectColor(item.subject_name ?? '');
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => { setSelectedHomework(item); setDetailModalVisible(true); }}
            >
              <View style={[styles.card, { borderLeftColor: color }]}>
                <View style={styles.cardTopRow}>
                  <View style={[styles.subjectChip, { backgroundColor: color + '18' }]}>
                    <Text style={[styles.subjectChipText, { color }]}>{item.subject_name}</Text>
                  </View>
                  <View style={[styles.dueBadge, { backgroundColor: due.bg }]}>
                    <Text style={[styles.dueBadgeText, { color: due.color }]}>{due.label}</Text>
                  </View>
                </View>
                <Text style={styles.cardClassText}>
                  {item.class_name} {item.class_section}
                </Text>
                <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                {item.attachment_url && (
                  <Image
                    source={{ uri: imageUrl(item.attachment_url)! }}
                    style={styles.thumb}
                    resizeMode="cover"
                  />
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* FAB */}
      {user?.role === 'teacher' && (
        <TouchableOpacity style={styles.fab} onPress={openCreateModal} activeOpacity={0.88}>
          <Icon name="plus" size={22} color="#FFFFFF" />
          <Text style={styles.fabLabel}>Assign Homework</Text>
        </TouchableOpacity>
      )}

      {/* ── Create Modal ── */}
      <Modal visible={createModalVisible} animationType="slide" onRequestClose={() => setCreateModalVisible(false)}>
        <ScrollView
          style={styles.modalRoot}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Modal header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
              <Icon name="close" size={22} color={TEXT_SECONDARY} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Assign Homework</Text>
            <View style={{ width: 22 }} />
          </View>

          {/* Class selector */}
          <Text style={styles.fieldLabel}>Class *</Text>
          <TouchableOpacity
            style={[styles.selector, classId && { borderColor: PRIMARY_COLOR }]}
            onPress={() => setShowClassDropdown(v => !v)}
          >
            <Text style={classId ? styles.selectorValue : styles.selectorPlaceholder}>
              {selectedClass ? `${selectedClass.name} ${selectedClass.section}` : 'Select a class'}
            </Text>
            <Icon name={showClassDropdown ? 'chevron-up' : 'chevron-down'} size={18} color={TEXT_SECONDARY} />
          </TouchableOpacity>
          {showClassDropdown && (
            <View style={styles.dropdownList}>
              {(lookupData?.classes || []).length === 0 ? (
                <Text style={styles.dropdownHint}>Create a class on the Dashboard first.</Text>
              ) : (
                lookupData.classes.map((cls: any) => (
                  <TouchableOpacity
                    key={cls.id}
                    style={styles.dropdownItem}
                    onPress={() => { setClassId(Number(cls.id)); setShowClassDropdown(false); }}
                  >
                    <Text style={styles.dropdownItemText}>{cls.name} {cls.section}</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}

          <Text style={styles.fieldLabel}>Subject Name *</Text>
          <TextInput
            label="e.g. Mathematics"
            value={subjectName}
            onChangeText={setSubjectName}
            mode="outlined"
            style={styles.input}
            outlineStyle={styles.inputOutline}
          />

          <Text style={styles.fieldLabel}>Description *</Text>
          <TextInput
            label="What should students do?"
            value={description}
            onChangeText={setDescription}
            mode="outlined"
            multiline
            numberOfLines={4}
            style={styles.input}
            outlineStyle={styles.inputOutline}
          />

          <Text style={styles.fieldLabel}>Due Date *</Text>
          <View style={styles.quickDateRow}>
            {[1, 3, 7].map(d => (
              <TouchableOpacity
                key={d}
                style={[styles.quickDateChip, dueDate === toDateString(d) && styles.quickDateChipActive]}
                onPress={() => setDueDate(toDateString(d))}
              >
                <Text style={[styles.quickDateChipText, dueDate === toDateString(d) && { color: '#FFF' }]}>
                  {d === 1 ? 'Tomorrow' : `+${d} days`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {Platform.OS === 'web' ? (
            <View style={styles.webDateWrap}>
              {/* @ts-expect-error web-only input */}
              <input
                type="date"
                value={normalizeDateInput(dueDate) || dueDate}
                min={toDateString(0)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDueDate(e.target.value)}
                style={{ width: '100%', padding: 14, fontSize: 15, borderRadius: 10, border: '1.5px solid #C8D0E0', marginBottom: 12 }}
              />
            </View>
          ) : (
            <TextInput
              label="Due Date (YYYY-MM-DD)"
              value={dueDate}
              onChangeText={setDueDate}
              mode="outlined"
              placeholder="YYYY-MM-DD"
              style={styles.input}
              outlineStyle={styles.inputOutline}
            />
          )}

          <Text style={styles.fieldLabel}>Homework Image *</Text>
          <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage}>
            <Icon name="image-plus" size={20} color={PRIMARY_COLOR} />
            <Text style={styles.imagePickerText}>{imageUri ? 'Change Image' : 'Attach Image'}</Text>
          </TouchableOpacity>
          {imageUri && (
            <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />
          )}

          {validationIssues.length > 0 && (
            <View style={styles.validationBox}>
              <Text style={styles.validationText}>
                Missing: {validationIssues.join(', ')}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.submitBtn,
              (validationIssues.length > 0 || createHomeworkMutation.isPending) && styles.submitBtnDisabled,
            ]}
            onPress={() => createHomeworkMutation.mutate()}
            disabled={validationIssues.length > 0 || createHomeworkMutation.isPending}
          >
            {createHomeworkMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size={18} />
            ) : (
              <Text style={styles.submitBtnText}>Post to Class</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </Modal>

      {/* ── Detail Modal ── */}
      <Modal visible={detailModalVisible} animationType="slide" onRequestClose={() => setDetailModalVisible(false)}>
        <ScrollView style={styles.modalRoot} contentContainerStyle={styles.modalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)}>
              <Icon name="close" size={22} color={TEXT_SECONDARY} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Homework Details</Text>
            <View style={{ width: 22 }} />
          </View>

          {selectedHomework && (() => {
            const color = subjectColor(selectedHomework.subject_name ?? '');
            const due = dueBadgeStyle(selectedHomework.due_date);
            return (
              <>
                <View style={[styles.detailSubjectRow, { borderLeftColor: color }]}>
                  <Text style={[styles.detailSubject, { color }]}>{selectedHomework.subject_name}</Text>
                  <Text style={styles.detailClass}>
                    {selectedHomework.class_name} {selectedHomework.class_section}
                  </Text>
                </View>
                <View style={[styles.dueBadge, { backgroundColor: due.bg, alignSelf: 'flex-start', marginBottom: 16 }]}>
                  <Text style={[styles.dueBadgeText, { color: due.color }]}>{due.label}</Text>
                </View>
                <Text style={styles.detailDesc}>{selectedHomework.description}</Text>
                {selectedHomework.attachment_url && (
                  <Image
                    source={{ uri: imageUrl(selectedHomework.attachment_url)! }}
                    style={styles.fullImage}
                    resizeMode="contain"
                  />
                )}
              </>
            );
          })()}
        </ScrollView>
      </Modal>
    </View>
  );
}

// ─────────────────── Styles ───────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BACKGROUND_COLOR },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: BACKGROUND_COLOR },
  listContent: { padding: 16, paddingBottom: 100 },

  // Empty
  emptyContainer: { alignItems: 'center', marginTop: 60, paddingHorizontal: 32 },
  emptyTitle:     { fontSize: 16, fontWeight: '700', color: TEXT_PRIMARY, marginTop: 16, marginBottom: 6 },
  emptySubtitle:  { fontSize: 13, color: TEXT_SECONDARY, textAlign: 'center', lineHeight: 19 },

  // Card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderLeftWidth: 4,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#1A2B5E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  subjectChip: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  subjectChipText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dueBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 0,
  },
  dueBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardClassText: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT_PRIMARY,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    lineHeight: 18,
  },
  thumb: {
    width: '100%',
    height: 110,
    borderRadius: 8,
    marginTop: 10,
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
  fabLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Modal
  modalRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  modalContent: { padding: 20, paddingBottom: 48 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_SECONDARY,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 4,
  },
  input: { backgroundColor: '#FFFFFF', marginBottom: 16, fontSize: 15 },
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
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
  },
  dropdownItemText: { fontSize: 14, color: TEXT_PRIMARY, fontWeight: '500' },
  dropdownHint:     { padding: 14, color: TEXT_SECONDARY, fontSize: 13 },

  // Quick date chips
  quickDateRow:       { flexDirection: 'row', gap: 8, marginBottom: 10 },
  quickDateChip: {
    borderWidth: 1.5,
    borderColor: '#C8D0E0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  quickDateChipActive: { backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR },
  quickDateChipText:  { fontSize: 12, fontWeight: '600', color: TEXT_PRIMARY },

  webDateWrap: { marginBottom: 16 },

  // Image picker
  imagePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: PRIMARY_COLOR,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: PRIMARY_LIGHT,
  },
  imagePickerText: { color: PRIMARY_COLOR, fontSize: 14, fontWeight: '600' },
  preview:   { width: '100%', height: 160, borderRadius: 10, marginBottom: 12 },
  fullImage: { width: '100%', height: 260, borderRadius: 10, marginTop: 16 },

  // Validation
  validationBox: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 3,
    borderLeftColor: ERROR_COLOR,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  validationText: { color: ERROR_COLOR, fontSize: 13, fontWeight: '500' },

  // Submit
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

  // Detail
  detailSubjectRow: {
    borderLeftWidth: 4,
    paddingLeft: 12,
    marginBottom: 14,
  },
  detailSubject: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  detailClass:   { fontSize: 13, color: TEXT_SECONDARY },
  detailDesc:    { fontSize: 15, color: TEXT_PRIMARY, lineHeight: 22, marginBottom: 12 },
});
