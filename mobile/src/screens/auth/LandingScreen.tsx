import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { Text, Surface, Button } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  SCHOOL_NAME,
  SCHOOL_MOTTO,
  SCHOOL_SUBTITLE,
  PRIMARY_COLOR,
  SECONDARY_COLOR,
  ACCENT_COLOR,
  TEXT_PRIMARY,
  TEXT_SECONDARY,
  BACKGROUND_COLOR,
} from '../../config/school';

type AuthStackParamList = {
  Landing: undefined;
  Login: { autofillEmail?: string; autofillPassword?: string } | undefined;
  Register: undefined;
};

type Props = NativeStackScreenProps<AuthStackParamList, 'Landing'>;

const { width } = Dimensions.get('window');

export default function LandingScreen({ navigation }: Props) {
  const trialAccounts = [
    {
      role: 'Admin',
      email: 'admin_trial@demo.com',
      desc: 'Full administrative access: manage schedules, announcements, & data.',
      icon: 'shield-account',
      color: '#E63946',
    },
    {
      role: 'Teacher',
      email: 'teacher_trial@demo.com',
      desc: 'Manage homework assignment, take attendance, view classes.',
      icon: 'school',
      color: '#2A9D8F',
    },
    {
      role: 'Student (10th B)',
      email: 'student_trial1@demo.com',
      desc: 'View personal attendance, homework submissions, notices, and schedule.',
      icon: 'account-student',
      color: '#457B9D',
    },
    {
      role: 'Student (8th A)',
      email: 'student_trial2@demo.com',
      desc: 'View grades, attendance history, notices, and course timetable.',
      icon: 'account-child',
      color: '#F4A261',
    },
  ];

  const handleQuickUse = (email: string) => {
    navigation.navigate('Login', {
      autofillEmail: email,
      autofillPassword: 'password123',
    });
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={PRIMARY_COLOR} />
      
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.hero}>
          <View style={styles.logoBadge}>
            <Icon name="rhombus-split" size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.schoolName}>{SCHOOL_NAME}</Text>
          <Text style={styles.schoolSubtitle}>{SCHOOL_SUBTITLE}</Text>
          <Text style={styles.schoolMotto}>"{SCHOOL_MOTTO}"</Text>
        </View>

        {/* Feature Cards Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Features</Text>
          <View style={styles.featuresRow}>
            <Surface style={styles.featureCard} elevation={1}>
              <Icon name="clipboard-check-outline" size={26} color={PRIMARY_COLOR} />
              <Text style={styles.featureTitle}>Attendance Tracker</Text>
              <Text style={styles.featureDesc}>Real-time tracking of student presence and status report history.</Text>
            </Surface>
            <Surface style={styles.featureCard} elevation={1}>
              <Icon name="book-open-page-variant-outline" size={26} color={PRIMARY_COLOR} />
              <Text style={styles.featureTitle}>Homework & Submissions</Text>
              <Text style={styles.featureDesc}>Submit files, receive feedback, and view grading outcomes.</Text>
            </Surface>
            <Surface style={styles.featureCard} elevation={1}>
              <Icon name="calendar-clock-outline" size={26} color={PRIMARY_COLOR} />
              <Text style={styles.featureTitle}>Smart Timetable</Text>
              <Text style={styles.featureDesc}>Access up-to-date day schedules and assigned course details.</Text>
            </Surface>
            <Surface style={styles.featureCard} elevation={1}>
              <Icon name="bullhorn-outline" size={26} color={PRIMARY_COLOR} />
              <Text style={styles.featureTitle}>Announcements & Notices</Text>
              <Text style={styles.featureDesc}>Stay informed with school-wide updates and specific group notices.</Text>
            </Surface>
          </View>
        </View>

        {/* Trial Accounts Dashboard */}
        <View style={styles.section}>
          <View style={styles.trialHeader}>
            <Text style={styles.sectionTitle}>Quick Test Trial Accounts</Text>
            <Text style={styles.sectionSubtitle}>Select an account to autofill credentials and test instantly</Text>
          </View>

          <View style={styles.trialList}>
            {trialAccounts.map((account, index) => (
              <Surface key={index} style={styles.trialCard} elevation={2}>
                <View style={styles.trialCardHeader}>
                  <View style={[styles.roleIconContainer, { backgroundColor: account.color + '15' }]}>
                    <Icon name={account.icon} size={22} color={account.color} />
                  </View>
                  <View style={styles.trialCardTitleBox}>
                    <Text style={styles.trialRole}>{account.role}</Text>
                    <Text style={styles.trialEmail}>{account.email}</Text>
                  </View>
                </View>
                <Text style={styles.trialDesc}>{account.desc}</Text>
                
                <TouchableOpacity
                  style={[styles.quickUseBtn, { borderColor: account.color }]}
                  onPress={() => handleQuickUse(account.email)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.quickUseBtnText, { color: account.color }]}>Autofill & Login</Text>
                  <Icon name="arrow-right-thin" size={18} color={account.color} />
                </TouchableOpacity>
              </Surface>
            ))}
          </View>
        </View>

        {/* Footer Actions */}
        <View style={styles.actionPanel}>
          <TouchableOpacity
            style={styles.primaryLoginBtn}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryLoginBtnText}>Access App Account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryRegisterBtn}
            onPress={() => navigation.navigate('Register')}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryRegisterBtnText}>New Student? Register Here</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.credits}>
          © 2026 {SCHOOL_NAME} · Industry Grade Security System
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: PRIMARY_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Platform.OS === 'ios' ? 70 : 50,
    paddingBottom: 40,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  schoolName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  schoolSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 12,
  },
  schoolMotto: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    marginTop: -12,
    marginBottom: 16,
  },
  featuresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8EDF7',
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginTop: 10,
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 11,
    color: TEXT_SECONDARY,
    lineHeight: 15,
  },
  trialHeader: {
    marginBottom: 4,
  },
  trialList: {
    marginTop: 8,
  },
  trialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8EDF7',
  },
  trialCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  roleIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  trialCardTitleBox: {
    flex: 1,
  },
  trialRole: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  trialEmail: {
    fontSize: 12,
    color: TEXT_SECONDARY,
  },
  trialDesc: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    lineHeight: 17,
    marginBottom: 14,
  },
  quickUseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  quickUseBtnText: {
    fontSize: 13,
    fontWeight: '700',
    marginRight: 6,
  },
  actionPanel: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  primaryLoginBtn: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 12,
  },
  primaryLoginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  secondaryRegisterBtn: {
    borderWidth: 1.5,
    borderColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryRegisterBtnText: {
    color: PRIMARY_COLOR,
    fontSize: 14,
    fontWeight: '700',
  },
  credits: {
    textAlign: 'center',
    color: '#9BA8C0',
    fontSize: 11,
    marginTop: 32,
    marginBottom: 12,
  },
});
