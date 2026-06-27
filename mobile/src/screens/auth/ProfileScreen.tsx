import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Text, TextInput, ActivityIndicator, Surface, Avatar } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import {
  PRIMARY_COLOR,
  SECONDARY_COLOR,
  BACKGROUND_COLOR,
  TEXT_PRIMARY,
  TEXT_SECONDARY,
  ERROR_COLOR,
  SUCCESS_COLOR,
} from '../../config/school';

type MainStackParamList = {
  HomeTabs: undefined;
  Profile: undefined;
};

type Props = NativeStackScreenProps<MainStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { user, signOut, signIn } = useContext(AuthContext);
  
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/auth/profile');
      const profileUser = response.data.user;
      if (profileUser) {
        setFirstName(profileUser.firstName || '');
        setLastName(profileUser.lastName || '');
        setPhone(profileUser.phone || '');
        setAddress(profileUser.address || '');
      }
    } catch (err: any) {
      setError('Failed to fetch profile details. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      setError('First name and Last name are required.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.put('/auth/profile', {
        firstName,
        lastName,
        phone,
        address,
        avatarUrl: user?.avatarUrl || null,
      });

      // Update locally in auth context
      if (user) {
        const updatedUser = {
          ...user,
          firstName,
          lastName,
          phone,
          address,
        };
        // Reuse authContext's user state updating mechanism
        const storedToken = await api.defaults.headers.Authorization?.toString().replace('Bearer ', '') || '';
        await signIn(storedToken, updatedUser);
      }

      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutPress = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to log out of the application?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', onPress: () => signOut(), style: 'destructive' },
      ]
    );
  };

  // Generate Initials for Avatar
  const getInitials = () => {
    const f = firstName.charAt(0).toUpperCase();
    const l = lastName.charAt(0).toUpperCase();
    return `${f}${l}` || 'U';
  };

  const getRoleLabel = () => {
    if (!user) return '';
    return user.role.charAt(0).toUpperCase() + user.role.slice(1);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        <Text style={{ marginTop: 12, color: TEXT_SECONDARY }}>Loading Profile...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* User Card / Banner */}
        <Surface style={styles.bannerCard} elevation={2}>
          <View style={styles.avatarRow}>
            <Avatar.Text 
              size={72} 
              label={getInitials()} 
              style={styles.avatar} 
              labelStyle={{ fontWeight: '700' }}
            />
            <View style={styles.userInfo}>
              <Text style={styles.fullName}>{firstName} {lastName}</Text>
              <Text style={styles.emailText}>{user?.email}</Text>
              <View style={styles.roleChip}>
                <Icon name="shield-check" size={14} color={PRIMARY_COLOR} style={{ marginRight: 4 }} />
                <Text style={styles.roleText}>{getRoleLabel()}</Text>
              </View>
            </View>
          </View>

          {user?.enrolledClass && (
            <View style={styles.classInfoBox}>
              <Text style={styles.classLabel}>Class Details</Text>
              <Text style={styles.classValue}>
                {user.enrolledClass.name} - Section {user.enrolledClass.section}
              </Text>
            </View>
          )}
        </Surface>

        {/* Form Card */}
        <Surface style={styles.formCard} elevation={1}>
          <Text style={styles.sectionHeader}>Personal Details</Text>

          {!!error && (
            <View style={[styles.msgBox, { backgroundColor: '#FEF2F2', borderColor: ERROR_COLOR }]}>
              <Text style={{ color: ERROR_COLOR, fontSize: 13, fontWeight: '500' }}>{error}</Text>
            </View>
          )}

          {!!success && (
            <View style={[styles.msgBox, { backgroundColor: '#F0FDF4', borderColor: SUCCESS_COLOR }]}>
              <Text style={{ color: SUCCESS_COLOR, fontSize: 13, fontWeight: '500' }}>{success}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>First Name</Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              mode="outlined"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              left={<TextInput.Icon icon="account-outline" />}
              placeholder="First Name"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Last Name</Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              mode="outlined"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              left={<TextInput.Icon icon="account-outline" />}
              placeholder="Last Name"
            />
          </View>

          <Text style={[styles.sectionHeader, { marginTop: 12 }]}>Contact Details</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone Number</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              mode="outlined"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              keyboardType="phone-pad"
              left={<TextInput.Icon icon="phone-outline" />}
              placeholder="e.g. +1 555-0199"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Residential Address</Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              mode="outlined"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              multiline
              numberOfLines={3}
              left={<TextInput.Icon icon="map-marker-outline" />}
              placeholder="Address details"
            />
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.8 }]}
            onPress={handleUpdateProfile}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size={20} />
            ) : (
              <>
                <Icon name="content-save-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.saveBtnText}>Save Profile Changes</Text>
              </>
            )}
          </TouchableOpacity>
        </Surface>

        {/* Logout Section */}
        <Surface style={styles.logoutCard} elevation={1}>
          <Text style={styles.logoutHeader}>System Access</Text>
          <Text style={styles.logoutDesc}>Sign out of your account on this device.</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogoutPress}>
            <Icon name="logout" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.logoutBtnText}>Log Out Account</Text>
          </TouchableOpacity>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: BACKGROUND_COLOR,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  bannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: PRIMARY_COLOR,
    marginRight: 18,
  },
  userInfo: {
    flex: 1,
  },
  fullName: {
    fontSize: 20,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  emailText: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    marginTop: 2,
    marginBottom: 8,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BACKGROUND_COLOR,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_COLOR,
  },
  classInfoBox: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E8EDF7',
  },
  classLabel: {
    fontSize: 11,
    color: TEXT_SECONDARY,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  classValue: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: '600',
    marginTop: 2,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 14,
  },
  msgBox: {
    borderLeftWidth: 3,
    borderRadius: 6,
    padding: 10,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: TEXT_SECONDARY,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    fontSize: 14,
  },
  inputOutline: {
    borderRadius: 10,
    borderColor: '#C8D0E0',
  },
  saveBtn: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  logoutHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  logoutDesc: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    marginTop: 2,
    marginBottom: 14,
  },
  logoutBtn: {
    backgroundColor: ERROR_COLOR,
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ERROR_COLOR,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
