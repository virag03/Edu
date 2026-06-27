import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  TouchableOpacity,
  StatusBar,
  ScrollView,
} from 'react-native';
import { TextInput, Text, useTheme, ActivityIndicator } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import {
  SCHOOL_NAME,
  SCHOOL_MOTTO,
  SCHOOL_SHORT_NAME,
  PRIMARY_COLOR,
  SECONDARY_COLOR,
  ACCENT_COLOR,
  TEXT_PRIMARY,
  ERROR_COLOR,
} from '../../config/school';

type AuthStackParamList = {
  Landing: undefined;
  Login: { autofillEmail?: string; autofillPassword?: string } | undefined;
  Register: undefined;
};

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation, route }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP State
  const [isOtpPhase, setIsOtpPhase] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [countdown, setCountdown] = useState(300); // 5 minutes
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const { signIn } = useContext(AuthContext);

  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Handle credentials autofill from Landing Screen
  useEffect(() => {
    if (route.params?.autofillEmail) {
      setEmail(route.params.autofillEmail);
    }
    if (route.params?.autofillPassword) {
      setPassword(route.params.autofillPassword);
    }
  }, [route.params]);

  // Handle OTP countdown timer
  useEffect(() => {
    if (isOtpPhase) {
      setCountdown(300);
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isOtpPhase]);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/login', { email, password });
      if (response.data.status === 'otp_required') {
        setIsOtpPhase(true);
      } else {
        const { token, user } = response.data;
        await signIn(token, user);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length < 6) {
      setError('Please enter a valid 6-digit OTP code.');
      return;
    }
    if (countdown === 0) {
      setError('OTP has expired. Please go back and request a new one.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/verify-otp', { email, otpCode });
      const { token, user } = response.data;
      await signIn(token, user);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid OTP code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isTrialUser = [
    'admin_trial@demo.com',
    'teacher_trial@demo.com',
    'student_trial1@demo.com',
    'student_trial2@demo.com'
  ].includes(email);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <StatusBar barStyle="light-content" backgroundColor={PRIMARY_COLOR} />

      {/* Gradient-style header */}
      <View style={styles.header}>
        {/* Back to landing button */}
        <TouchableOpacity 
          style={{ position: 'absolute', left: 20, top: Platform.OS === 'ios' ? 64 : 44, flexDirection: 'row', alignItems: 'center' }} 
          onPress={() => navigation.navigate('Landing')}
        >
          <Icon name="arrow-left" size={20} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', marginLeft: 6, fontWeight: '600' }}>Back</Text>
        </TouchableOpacity>

        {/* School emblem circle */}
        <View style={styles.emblem}>
          <Text style={styles.emblemText}>{SCHOOL_SHORT_NAME}</Text>
        </View>
        <Text style={styles.schoolName}>{SCHOOL_NAME}</Text>
        <Text style={styles.schoolMotto}>{SCHOOL_MOTTO}</Text>
      </View>

      {/* Card */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.card,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {!isOtpPhase ? (
            <>
              <Text style={styles.cardTitle}>Welcome Back</Text>
              <Text style={styles.cardSubtitle}>Sign in to your account</Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  mode="outlined"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  style={styles.input}
                  outlineStyle={styles.inputOutline}
                  left={<TextInput.Icon icon="email-outline" color={PRIMARY_COLOR} />}
                  placeholder="you@school.edu"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  mode="outlined"
                  secureTextEntry={!showPassword}
                  style={styles.input}
                  outlineStyle={styles.inputOutline}
                  left={<TextInput.Icon icon="lock-outline" color={PRIMARY_COLOR} />}
                  right={
                    <TextInput.Icon
                      icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      onPress={() => setShowPassword(!showPassword)}
                      color="#9BA8C0"
                    />
                  }
                  placeholder="••••••••"
                />
              </View>

              <TouchableOpacity
                style={[styles.signInBtn, loading && { opacity: 0.75 }]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size={20} />
                ) : (
                  <Text style={styles.signInBtnText}>Sign In</Text>
                )}
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.registerBtn}
                onPress={() => navigation.navigate('Register')}
                activeOpacity={0.8}
              >
                <Text style={styles.registerBtnText}>New Student? Create Account</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.cardTitle}>Verify Login</Text>
              <Text style={styles.cardSubtitle}>
                Enter the 6-digit security OTP sent to {email}
              </Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {isTrialUser && (
                <View style={{ backgroundColor: '#EBF8FF', padding: 12, borderRadius: 8, marginBottom: 16 }}>
                  <Text style={{ color: '#2B6CB0', fontSize: 13, fontWeight: '600' }}>
                    💡 Trial Account Mode
                  </Text>
                  <Text style={{ color: '#2D3748', fontSize: 12, marginTop: 4 }}>
                    Use the fallback OTP <Text style={{ fontWeight: '700' }}>123456</Text> or find the dynamic OTP in your server terminal.
                  </Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>OTP Verification Code</Text>
                <TextInput
                  value={otpCode}
                  onChangeText={(val) => setOtpCode(val.replace(/[^0-9]/g, ''))}
                  mode="outlined"
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, { letterSpacing: 8, fontSize: 18, textAlign: 'center' }]}
                  outlineStyle={styles.inputOutline}
                  left={<TextInput.Icon icon="shield-key-outline" color={PRIMARY_COLOR} />}
                  placeholder="••••••"
                />
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Text style={{ fontSize: 13, color: '#6B7B99', fontWeight: '500' }}>
                  Valid for: <Text style={{ color: countdown < 60 ? ERROR_COLOR : '#E28A12', fontWeight: '700' }}>{formatTime(countdown)}</Text>
                </Text>
                
                {countdown === 0 && (
                  <TouchableOpacity onPress={handleLogin} disabled={loading}>
                    <Text style={{ fontSize: 13, color: PRIMARY_COLOR, fontWeight: '700' }}>Resend OTP</Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={[styles.signInBtn, (loading || countdown === 0) && { opacity: 0.75 }]}
                onPress={handleVerifyOtp}
                disabled={loading || countdown === 0}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size={20} />
                ) : (
                  <Text style={styles.signInBtnText}>Verify & Log In</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={{ alignSelf: 'center', marginTop: 24 }}
                onPress={() => {
                  setIsOtpPhase(false);
                  setOtpCode('');
                  setError('');
                }}
              >
                <Text style={{ color: PRIMARY_COLOR, fontSize: 14, fontWeight: '700' }}>
                  ← Back to Login Credentials
                </Text>
              </TouchableOpacity>
            </>
          )}
        </Animated.View>

        <Text style={styles.footer}>
          Secure · Professional · Built for Schools
        </Text>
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
    paddingTop: Platform.OS === 'ios' ? 72 : 52,
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  emblem: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emblemText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  schoolName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
    marginBottom: 6,
  },
  schoolMotto: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 24,
    minHeight: 480,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6B7B99',
    marginBottom: 28,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 3,
    borderLeftColor: ERROR_COLOR,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    color: ERROR_COLOR,
    fontSize: 13,
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7B99',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    fontSize: 15,
  },
  inputOutline: {
    borderRadius: 10,
    borderColor: '#C8D0E0',
  },
  signInBtn: {
    backgroundColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  signInBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E8EDF7',
  },
  dividerLabel: {
    marginHorizontal: 12,
    color: '#9BA8C0',
    fontSize: 12,
    fontWeight: '600',
  },
  registerBtn: {
    borderWidth: 1.5,
    borderColor: PRIMARY_COLOR,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  registerBtnText: {
    color: PRIMARY_COLOR,
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    textAlign: 'center',
    color: '#9BA8C0',
    fontSize: 11,
    paddingBottom: 32,
    paddingTop: 8,
  },
});
