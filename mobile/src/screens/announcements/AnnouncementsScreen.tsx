import React, { useContext, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  TouchableOpacity,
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
} from '../../config/school';

const SCOPE_COLORS: Record<string, { bg: string; border: string; text: string; label: string }> = {
  school: { bg: '#EEF3FF', border: PRIMARY_COLOR, text: PRIMARY_COLOR, label: 'School' },
  class:  { bg: '#E0F7FA', border: '#00695C',     text: '#00695C',     label: 'Class'  },
};

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0] ?? '').join('').toUpperCase().slice(0, 2);
}

export default function AnnouncementsScreen() {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [title,       setTitle]       = useState('');
  const [content,     setContent]     = useState('');
  const [noticeScope, setNoticeScope] = useState<'school' | 'class'>('school');
  const [targetRole,  setTargetRole]  = useState<'all' | 'teacher' | 'student'>('all');
  const [classId,     setClassId]     = useState<number | null>(null);
  const [showClassDropdown, setShowClassDropdown] = useState(false);

  const { data: announcements, isLoading } = useQuery({
    queryKey: ['announcements'],
    queryFn: async () => (await api.get('/announcements')).data,
  });

  const { data: teacherClasses } = useQuery({
    queryKey: ['teacherClassesNotices'],
    queryFn: async () => (await api.get('/teacher/classes')).data,
    enabled: user?.role === 'teacher',
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/announcements', data),
    onSuccess: () => {
      Alert.alert('✓ Published', 'Notice published successfully!');
      setCreateModalVisible(false);
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setTitle(''); setContent(''); setNoticeScope('school'); setClassId(null);
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message || 'Failed'),
  });

  const canPost = user?.role === 'admin' || user?.role === 'teacher';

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
        data={announcements}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="bullhorn-outline" size={56} color="#C8D0E0" />
            <Text style={styles.emptyTitle}>No Notices Yet</Text>
            <Text style={styles.emptySubtitle}>School and class notices will appear here.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isClass = item.scope === 'class';
          const scopeStyle = isClass ? SCOPE_COLORS.class : SCOPE_COLORS.school;
          const badgeLabel = isClass
            ? `${item.class_name || ''} ${item.class_section || ''}`.trim() || 'Class'
            : (item.target_role === 'all' ? 'All Staff & Students' : item.target_role?.toUpperCase() ?? 'SCHOOL');
          const authorName = item.author || 'Staff';
          const initials = getInitials(authorName);

          return (
            <View style={[styles.card, { borderLeftColor: scopeStyle.border }]}>
              {/* Scope badge */}
              <View style={[styles.scopeBadge, { backgroundColor: scopeStyle.bg }]}>
                <Text style={[styles.scopeBadgeText, { color: scopeStyle.text }]}>
                  {scopeStyle.label.toUpperCase()}
                </Text>
              </View>

              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardContent}>{item.content}</Text>

              {/* Audience tag */}
              <View style={styles.audienceRow}>
                <Icon name="account-group-outline" size={12} color={scopeStyle.text} />
                <Text style={[styles.audienceText, { color: scopeStyle.text }]}>
                  {' '}{badgeLabel}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                {/* Author avatar */}
                <View style={styles.authorAvatar}>
                  <Text style={styles.authorAvatarText}>{initials}</Text>
                </View>
                <View style={styles.authorInfo}>
                  <Text style={styles.authorName}>{authorName}</Text>
                  <Text style={styles.noticeDate}>
                    {new Date(item.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* FAB */}
      {canPost && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setCreateModalVisible(true)}
          activeOpacity={0.88}
        >
          <Icon name="bullhorn" size={20} color="#FFFFFF" />
          <Text style={styles.fabLabel}>Post Notice</Text>
        </TouchableOpacity>
      )}

      {/* ── Create Modal ── */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <ScrollView
          style={styles.modalRoot}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
              <Icon name="close" size={22} color={TEXT_SECONDARY} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Publish Notice</Text>
            <View style={{ width: 22 }} />
          </View>

          {/* Scope selector */}
          <Text style={styles.fieldLabel}>Notice Type</Text>
          <SegmentedButtons
            value={noticeScope}
            onValueChange={(v: any) => setNoticeScope(v)}
            buttons={[
              { value: 'school', label: 'Whole School' },
              { value: 'class',  label: 'One Class'    },
            ]}
            style={{ marginBottom: 16 }}
          />

          {/* Audience (admin + school) */}
          {noticeScope === 'school' && user?.role === 'admin' && (
            <>
              <Text style={styles.fieldLabel}>Audience</Text>
              <SegmentedButtons
                value={targetRole}
                onValueChange={(v: any) => setTargetRole(v)}
                buttons={[
                  { value: 'all',     label: 'All'      },
                  { value: 'student', label: 'Students' },
                  { value: 'teacher', label: 'Teachers' },
                ]}
                style={{ marginBottom: 16 }}
              />
            </>
          )}

          {/* Class selector */}
          {noticeScope === 'class' && (
            <>
              <Text style={styles.fieldLabel}>Class</Text>
              <TouchableOpacity
                style={[styles.selector, classId && { borderColor: PRIMARY_COLOR }]}
                onPress={() => setShowClassDropdown(v => !v)}
              >
                <Text style={classId ? styles.selectorValue : styles.selectorPlaceholder}>
                  {classId
                    ? `${teacherClasses?.find((c: any) => c.id === classId)?.name} ${teacherClasses?.find((c: any) => c.id === classId)?.section}`
                    : 'Select a class'}
                </Text>
                <Icon name={showClassDropdown ? 'chevron-up' : 'chevron-down'} size={18} color={TEXT_SECONDARY} />
              </TouchableOpacity>
              {showClassDropdown && (
                <View style={styles.dropdownList}>
                  {(teacherClasses || []).map((cls: any) => (
                    <TouchableOpacity
                      key={cls.id}
                      style={styles.dropdownItem}
                      onPress={() => { setClassId(cls.id); setShowClassDropdown(false); }}
                    >
                      <Text style={styles.dropdownItemText}>{cls.name} {cls.section}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}

          {/* Title */}
          <Text style={styles.fieldLabel}>Title *</Text>
          <TextInput
            label="Notice title"
            value={title}
            onChangeText={setTitle}
            mode="outlined"
            style={styles.input}
            outlineStyle={styles.inputOutline}
          />

          {/* Content */}
          <Text style={styles.fieldLabel}>Content *</Text>
          <TextInput
            label="Notice content"
            value={content}
            onChangeText={setContent}
            mode="outlined"
            multiline
            numberOfLines={6}
            style={styles.input}
            outlineStyle={styles.inputOutline}
          />

          <TouchableOpacity
            style={[
              styles.submitBtn,
              (!title || !content || (noticeScope === 'class' && !classId) || createMutation.isPending)
                && styles.submitBtnDisabled,
            ]}
            onPress={() =>
              createMutation.mutate({
                title,
                content,
                scope: noticeScope,
                class_id: noticeScope === 'class' ? classId : undefined,
                target_role: noticeScope === 'school' ? targetRole : undefined,
              })
            }
            disabled={!title || !content || (noticeScope === 'class' && !classId) || createMutation.isPending}
          >
            {createMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size={18} />
            ) : (
              <Text style={styles.submitBtnText}>Publish Notice</Text>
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
  scopeBadge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 10,
  },
  scopeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 6,
    lineHeight: 21,
  },
  cardContent: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    lineHeight: 19,
    marginBottom: 10,
  },
  audienceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  audienceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EEF1F8',
    paddingTop: 10,
    gap: 10,
  },
  authorAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: PRIMARY_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorAvatarText: { color: PRIMARY_COLOR, fontSize: 11, fontWeight: '700' },
  authorInfo:       {},
  authorName:       { fontSize: 12, fontWeight: '600', color: TEXT_PRIMARY },
  noticeDate:       { fontSize: 11, color: TEXT_SECONDARY },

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
  modalHeader: {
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
