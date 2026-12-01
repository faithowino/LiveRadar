import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from '../../styles/app.styles';
import { useProfile, type VerificationType } from './use-profile';

export default function VerifyHostScreen() {
  const { updateHostProfile } = useProfile();
  const [verificationType, setVerificationType] = useState<Exclude<VerificationType, null>>('student');
  const [studentEmail, setStudentEmail] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [demoCodeVisible, setDemoCodeVisible] = useState(false);
  const [organizationName, setOrganizationName] = useState('');

  const previewDemoCode = () => {
    if (!studentEmail.trim().toLowerCase().endsWith('.edu')) {
      Alert.alert('Use a .edu email', 'Enter a valid campus email address to preview this flow.');
      return;
    }

    setDemoCodeVisible(true);
  };

  const finishDemoVerification = (type: Exclude<VerificationType, null>, organization: string) => {
    updateHostProfile({
      isVerified: true,
      verificationMode: 'demo',
      verificationType: type,
      organizationName: organization,
    });
    router.replace('/profile/hosted-events');
  };

  const verifyStudent = () => {
    if (demoCode !== '123456') {
      Alert.alert('Demo code does not match', 'Enter the demo code shown above: 123456.');
      return;
    }

    finishDemoVerification('student', studentEmail.split('@')[0] || 'Campus host');
  };

  const verifyBusiness = () => {
    if (!organizationName.trim()) {
      Alert.alert('Organization required', 'Enter the name of your business or organization.');
      return;
    }

    finishDemoVerification('business', organizationName.trim());
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hostScreen}>
        <View style={styles.hostScreenHeader}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to profile"
            style={styles.profileEditorBackButton}
            onPress={() => router.replace('/profile')}
          >
            <Ionicons name="arrow-back" size={22} color="#2C2A29" />
          </TouchableOpacity>
          <Text style={styles.profileEditorTitle}>Verify host</Text>
          <View style={styles.profileEditorHeaderSpacer} />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.hostScreenContent}
        >
          <View style={styles.hostDemoNotice}>
            <Ionicons name="information-circle-outline" size={20} color="#8B5C18" />
            <Text style={styles.hostDemoNoticeText}>
              Prototype only. No email is sent and no real person or business is verified.
            </Text>
          </View>

          <Text style={styles.profileSectionTitle}>Choose a demo verification path</Text>
          <View style={styles.hostVerificationTabs}>
            {([
              ['student', 'Student / club'],
              ['business', 'Local business'],
            ] as const).map(([type, label]) => {
              const selected = verificationType === type;
              return (
                <TouchableOpacity
                  key={type}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={[
                    styles.hostVerificationTab,
                    selected && styles.hostVerificationTabActive,
                  ]}
                  onPress={() => setVerificationType(type)}
                >
                  <Text
                    style={[
                      styles.hostVerificationTabText,
                      selected && styles.hostVerificationTabTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {verificationType === 'student' ? (
            <View style={styles.hostFormCard}>
              <Text style={styles.profileFieldLabel}>Campus email</Text>
              <TextInput
                accessibilityLabel="Campus email"
                style={styles.profileField}
                value={studentEmail}
                onChangeText={setStudentEmail}
                placeholder="you@cornell.edu"
                placeholderTextColor="#A0988E"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.profileSecondaryAction}
                onPress={previewDemoCode}
              >
                <Text style={styles.profileSecondaryActionText}>Preview OTP step</Text>
              </TouchableOpacity>
              {demoCodeVisible ? (
                <>
                  <Text style={styles.hostDemoCodeMessage}>
                    Demo OTP: 123456. This code is shown here only; no message was sent.
                  </Text>
                  <Text style={styles.profileFieldLabel}>One-time code</Text>
                  <TextInput
                    accessibilityLabel="One-time code"
                    style={styles.profileField}
                    value={demoCode}
                    onChangeText={setDemoCode}
                    placeholder="Enter 123456"
                    placeholderTextColor="#A0988E"
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.profileSaveButton}
                    onPress={verifyStudent}
                  >
                    <Text style={styles.profileSaveButtonText}>Continue in demo</Text>
                  </TouchableOpacity>
                </>
              ) : null}
            </View>
          ) : (
            <View style={styles.hostFormCard}>
              <Text style={styles.profileFieldLabel}>Business or organization</Text>
              <TextInput
                accessibilityLabel="Business or organization"
                style={styles.profileField}
                value={organizationName}
                onChangeText={setOrganizationName}
                placeholder="Organization name"
                placeholderTextColor="#A0988E"
                maxLength={80}
              />
              <Text style={styles.hostBusinessHelp}>
                The real verification flow can collect business details once connected to a trusted
                verification service.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.profileSaveButton}
                onPress={verifyBusiness}
              >
                <Text style={styles.profileSaveButtonText}>Continue in demo</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
