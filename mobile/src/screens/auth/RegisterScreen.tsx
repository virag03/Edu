import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { TextInput, Text, ActivityIndicator } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import {
  SCHOOL_NAME,
  SCHOOL_SHORT_NAME,
  PRIMARY_COLOR,
  TEXT_PRIMARY,
  ERROR_COLOR,
  BACKGROUND_COLOR,
} from '../../config/school';

type AuthStackParamList = { Login: undefined; Register: undefined };
type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [classId, setClassId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showClasses, setShowClasses] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { data: classes = [] } = useQuery({
    queryKey: ['publicClasses'],
    queryFn: async () => {
      const res = await api.get('/classes');
      return res.data;
    },
  });

  const selectedClass = classes.find((c: any) => c.id === classId);

  const handleRegister = async () => {
    if (!email || !password || !classId) {
      setError('Email, password, and class are required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/register', { email, password, firstName, lastName, classId });
      alert('Account created! Please sign in.');
      navigation.navigate('Login');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <StatusBar barStyle="light-content" backgroundColor={PRIMARY_COLOR} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.emblem}>
          <Text style={styles.emblemText}>{SCHOOL_SHORT_NAME}</Text>
        </View>
        <Text style={styles.headerTitle}>{SCHOOL_NAME}</Text>
        <Text style={styles.headerSubtitle}>Student Registration</Text>
      </View>

      {/* Form Card */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>

          {/* Step hint */}
          <View style={styles.stepRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>Step 1 of 1</Text>
            </View>
            <Text style={styles.stepHint}>
              Select your class, then fill in your details
            </Text>
          </View>

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Class selector */}
          <Text style={styles.label}>Your Class *</Text>
          <TouchableOpacity
            style={[
              styles.classSelector,
              classId ? styles.classSelectorSelected : {},
            ]}
            onPress={() => setShowClasses(!showClasses)}
            activeOpacity={0.8}
          >
            <Text style={classId ? styles.classSelectorValueText : styles.classSelectorPlaceholder}>
              {selectedClass
                ? `${selectedClass.name} ${selectedClass.section}${selectedClass.teacher_name ? ` · ${selectedClass.teacher_name}` : ''}`
                : classes.length === 0
                  ? 'No classes available — ask your teacher'
                  : 'Tap to select your class'}
            </Text>
            <Text style={styles.chevron}>{showClasses ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {showClasses && (
            <View style={styles.dropdownList}>
              {classes.map((cls: any) => (
                <TouchableOpacity
                  key={cls.id}
                  style={[
                    styles.dropdownItem,
                    classId === cls.id && styles.dropdownItemSelected,
                  ]}
                  onPress={() => {
                    setClassId(cls.id);
                    setShowClasses(false);
                  }}
                >
                  <Text style={[
                    styles.dropdownItemText,
                    classId === cls.id && { color: PRIMARY_COLOR, fontWeight: '700' },
                  ]}>
                    {cls.name} {cls.section}
                  </Text>
                  {cls.teacher_name && (
                    <Text style={styles.dropdownItemSub}>{cls.teacher_name}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Name row */}
          <View style={styles.nameRow}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>First Name</Text>
              <TextInput
                value={firstName}
                onChangeText={setFirstName}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                placeholder="Aarav"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Last Name</Text>
              <TextInput
                value={lastName}
                onChangeText={setLastName}
                mode="outlined"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                placeholder="Shah"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address *</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              mode="outlined"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@school.edu"
              left={<TextInput.Icon icon="email-outline" color={PRIMARY_COLOR} />}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              mode="outlined"
              secureTextEntry={!showPassword}
              style={styles.input}
              outlineStyle={styles.inputOutline}
              placeholder="Min. 8 characters"
              left={<TextInput.Icon icon="lock-outline" color={PRIMARY_COLOR} />}
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  onPress={() => setShowPassword(!showPassword)}
                  color="#9BA8C0"
                />
              }
            />
          </View>

          <View style={styles.noteBox}>
            <Text style={styles.noteText}>
              💡 This account is shared with parents to track progress.
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.createBtn,
              (!classId || loading) && styles.createBtnDisabled,
            ]}
            onPress={handleRegister}
            disabled={!classId || loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size={20} />
            ) : (
              <Text style={styles.createBtnText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginLinkText}>
              Already have an account?{' '}
              <Text style={{ color: PRIMARY_COLOR, fontWeight: '700' }}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PRIMARY_COLOR,
  },
  header: {
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  backBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 40,
    left: 20,
  },
  backBtnText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    fontWeight: '600',
  },
  emblem: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  emblemText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
  },
  scrollContent: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
    minHeight: 480,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  stepBadge: {
    backgroundColor: '#E8EDF7',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_COLOR,
    letterSpacing: 0.3,
  },
  stepHint: {
    flex: 1,
    fontSize: 12,
    color: '#6B7B99',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 3,
    borderLeftColor: ERROR_COLOR,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: ERROR_COLOR,
    fontSize: 13,
    fontWeight: '500',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7B99',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  classSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 4,
    backgroundColor: '#FAFBFD',
  },
  classSelectorSelected: {
    borderColor: PRIMARY_COLOR,
    backgroundColor: '#F0F3FF',
  },
  classSelectorPlaceholder: {
    color: '#9BA8C0',
    fontSize: 14,
    flex: 1,
  },
  classSelectorValueText: {
    color: TEXT_PRIMARY,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  chevron: {
    color: '#9BA8C0',
    fontSize: 11,
    marginLeft: 8,
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#C8D0E0',
    borderRadius: 10,
    backgroundColor: '#FAFBFD',
    marginBottom: 16,
    maxHeight: 180,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F8',
  },
  dropdownItemSelected: {
    backgroundColor: '#F0F3FF',
  },
  dropdownItemText: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: '500',
  },
  dropdownItemSub: {
    fontSize: 11,
    color: '#9BA8C0',
    marginTop: 2,
  },
  nameRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  inputGroup: {
    marginBottom: 14,
  },
  input: {
    backgroundColor: '#FFFFFF',
    fontSize: 15,
  },
  inputOutline: {
    borderRadius: 10,
    borderColor: '#C8D0E0',
  },
  noteBox: {
    backgroundColor: '#FFF8EC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    marginTop: 4,
  },
  noteText: {
    fontSize: 12,
    color: '#8B6914',
    lineHeight: 18,
  },
  createBtn: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  createBtnDisabled: {
    backgroundColor: '#A0AFCC',
    shadowOpacity: 0,
    elevation: 0,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  loginLink: {
    marginTop: 20,
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 14,
    color: '#6B7B99',
  },
});
