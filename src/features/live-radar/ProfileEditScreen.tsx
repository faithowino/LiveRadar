import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from '../../styles/app.styles';
import { useProfile } from './use-profile';

const INTEREST_OPTIONS = [
  'Music',
  'Arts',
  'Community',
  'Food',
  'Sports & Fitness',
  'Volunteering',
  'Outdoors',
  'Nightlife',
];

type ProfileDraft = ReturnType<typeof useProfile>['attendeeProfile'];

export default function ProfileEditScreen() {
  const { attendeeProfile, updateAttendeeProfile } = useProfile();
  const [draft, setDraft] = useState<ProfileDraft>(attendeeProfile);

  const saveProfile = () => {
    if (!draft.name.trim()) {
      Alert.alert('Name required', 'Please add a name before saving your profile.');
      return;
    }

    updateAttendeeProfile({
      ...draft,
      name: draft.name.trim(),
      bio: draft.bio.trim(),
      location: draft.location.trim(),
      locationContext: draft.locationContext.trim(),
    });
    router.replace('/profile');
  };

  const choosePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setDraft((currentDraft) => ({ ...currentDraft, avatarUri: result.assets[0].uri }));
      }
    } catch {
      Alert.alert('Could not open photos', 'Please try selecting a profile photo again.');
    }
  };

  const toggleInterest = (interest: string) => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      interests: currentDraft.interests.includes(interest)
        ? currentDraft.interests.filter((item) => item !== interest)
        : [...currentDraft.interests, interest],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.profileEditorScreen}>
        <View style={styles.profileEditorHeader}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to profile"
            style={styles.profileEditorBackButton}
            onPress={() => router.replace('/profile')}
          >
            <Ionicons name="arrow-back" size={22} color="#2C2A29" />
          </TouchableOpacity>
          <Text style={styles.profileEditorTitle}>Edit profile</Text>
          <View style={styles.profileEditorHeaderSpacer} />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.profileEditorContent}
        >
          <View style={styles.profileEditorAvatarRow}>
            {draft.avatarUri ? (
              <Image source={{ uri: draft.avatarUri }} style={styles.profileEditorAvatar} />
            ) : (
              <View style={styles.profileEditorAvatar}>
                <Ionicons name="person" size={32} color="#7A5CFF" />
              </View>
            )}
            <View style={styles.profilePhotoActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.profilePhotoButton}
                onPress={choosePhoto}
              >
                <Ionicons name="image-outline" size={17} color="#4B2E83" />
                <Text style={styles.profilePhotoButtonText}>
                  {draft.avatarUri ? 'Change photo' : 'Add photo'}
                </Text>
              </TouchableOpacity>
              {draft.avatarUri ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setDraft((currentDraft) => ({ ...currentDraft, avatarUri: null }))}
                >
                  <Text style={styles.profileRemovePhoto}>Remove photo</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <Text style={styles.profileFieldLabel}>Name</Text>
          <TextInput
            accessibilityLabel="Name"
            style={styles.profileField}
            value={draft.name}
            onChangeText={(name) => setDraft((currentDraft) => ({ ...currentDraft, name }))}
            placeholder="Your name"
            placeholderTextColor="#A0988E"
            maxLength={60}
            returnKeyType="next"
          />

          <Text style={styles.profileFieldLabel}>Bio</Text>
          <TextInput
            accessibilityLabel="Bio"
            style={[styles.profileField, styles.profileBioField]}
            value={draft.bio}
            onChangeText={(bio) => setDraft((currentDraft) => ({ ...currentDraft, bio }))}
            placeholder="What are you into?"
            placeholderTextColor="#A0988E"
            multiline
            maxLength={180}
            textAlignVertical="top"
          />
          <Text style={styles.profileCharacterCount}>{draft.bio.length}/180</Text>

          <Text style={styles.profileFieldLabel}>Location</Text>
          <TextInput
            accessibilityLabel="Location"
            style={styles.profileField}
            value={draft.location}
            onChangeText={(location) =>
              setDraft((currentDraft) => ({ ...currentDraft, location }))
            }
            placeholder="City, State"
            placeholderTextColor="#A0988E"
            maxLength={80}
            returnKeyType="done"
          />

          <Text style={styles.profileFieldLabel}>Campus or neighborhood (optional)</Text>
          <TextInput
            accessibilityLabel="Campus or neighborhood"
            style={styles.profileField}
            value={draft.locationContext}
            onChangeText={(locationContext) =>
              setDraft((currentDraft) => ({ ...currentDraft, locationContext }))
            }
            placeholder="South Hill"
            placeholderTextColor="#A0988E"
            maxLength={60}
            returnKeyType="done"
          />

          <Text style={styles.profileFieldLabel}>Interests</Text>
          <Text style={styles.profileInterestHint}>
            Pick the kinds of events you want to see first.
          </Text>
          <View style={styles.profileInterestChips}>
            {INTEREST_OPTIONS.map((interest) => {
              const selected = draft.interests.includes(interest);
              return (
                <TouchableOpacity
                  key={interest}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  style={[
                    styles.profileInterestChip,
                    selected && styles.profileInterestChipSelected,
                  ]}
                  onPress={() => toggleInterest(interest)}
                >
                  <Text
                    style={[
                      styles.profileInterestText,
                      selected && styles.profileInterestTextSelected,
                    ]}
                  >
                    {interest}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.profileEditorActions}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.profileCancelButton}
            onPress={() => router.replace('/profile')}
          >
            <Text style={styles.profileCancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.profileSaveButton}
            onPress={saveProfile}
          >
            <Text style={styles.profileSaveButtonText}>Save changes</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
