import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { DECLINE_REASONS } from '../data/constants';
import { PrimaryButton, SecondaryButton } from '../components/UIPrimitives';

type TabKey = 'received' | 'sent' | 'accepted' | 'declined';

export function InterestsScreen({
  onOpenProfile,
  onOpenChat,
}: {
  onOpenProfile: (profileId: string) => void;
  onOpenChat: (chatId: string) => void;
}) {
  const { currentUser, allProfiles, interests, respondInterest, t } = useApp();
  const [tab, setTab] = useState<TabKey>('received');

  const filtered = interests.filter((item) => {
    if (tab === 'received') return item.toUserId === currentUser.id && item.status === 'pending';
    if (tab === 'sent') return item.fromUserId === currentUser.id && item.status === 'pending';
    if (tab === 'accepted') return item.status === 'accepted';
    return item.status === 'declined';
  });

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.interests.title}</Text>
      </View>

      <View style={styles.tabsRow}>
        {(['received', 'sent', 'accepted', 'declined'] as TabKey[]).map((key) => (
          <TouchableOpacity
            key={key}
            style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
            onPress={() => setTab(key)}
          >
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>
              {t.interests[key]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t.interests.empty}</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const otherId = item.fromUserId === currentUser.id ? item.toUserId : item.fromUserId;
            const profile = allProfiles.find((p) => p.id === otherId);
            if (!profile) return null;

            return (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={styles.cardTop}
                  onPress={() => onOpenProfile(profile.id)}
                  activeOpacity={0.85}
                >
                  <Image source={{ uri: profile.photos[0] }} style={styles.avatar} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.name}>{profile.fullName}</Text>
                    <Text style={styles.meta}>
                      {profile.age} yrs • {profile.currentCity}, {profile.currentState}
                    </Text>
                    {item.note ? <Text style={styles.note}>{`"${item.note}"`}</Text> : null}
                  </View>
                </TouchableOpacity>

                {tab === 'received' && (
                  <View style={styles.btnRow}>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        title={t.interests.accept}
                        onPress={() => respondInterest(item.id, 'accepted')}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <SecondaryButton
                        title={t.interests.decline}
                        onPress={() => respondInterest(item.id, 'declined', DECLINE_REASONS[0])}
                      />
                    </View>
                  </View>
                )}

                {tab === 'accepted' && (
                  <View style={{ marginTop: 12 }}>
                    <PrimaryButton
                      title="Open Chat"
                      onPress={() => onOpenChat(`chat_${profile.id}`)}
                    />
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 50,
    paddingHorizontal: Spacing.xl,
    paddingBottom: 14,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.textPrimary },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: Colors.crimsonPrimary },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.crimsonPrimary },
  content: { padding: Spacing.lg },
  emptyCard: {
    backgroundColor: Colors.surface,
    padding: Spacing.xl,
    borderRadius: Radii.lg,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.surfaceMuted },
  name: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  note: { fontSize: 12, fontStyle: 'italic', color: Colors.maroonDeep, marginTop: 6 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
});
