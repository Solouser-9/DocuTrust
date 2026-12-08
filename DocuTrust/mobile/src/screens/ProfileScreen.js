import React, { useCallback, useState, useSyncExternalStore, useEffect } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { SERIF, type } from '../core/theme/typography';
import { usePresenter } from '../mvp/usePresenter';
import { ProfilePresenter } from '../microservices/profile/presenters';
import { roleLabel, roleTone } from '../microservices/auth/model';
import { formatDate } from '../core/utils/formatters';
import { API_URL } from '../core/config/env';
import { tapLight } from '../core/utils/haptics';
import Screen from '../components/Screen';
import Avatar from '../components/Avatar';
import AppCard from '../components/AppCard';
import AppButton from '../components/AppButton';
import StampBadge from '../components/StampBadge';
import ListItem from '../components/ListItem';
import ConfirmDialog from '../components/ConfirmDialog';
import { AuthStore } from '../core/store/AuthStore';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

// Global cache to survive navigation
let globalAvatarUrlCache = null;

export default function ProfileScreen({ navigation }) {
    const styles = useThemedStyles(makeStyles);
    const [state, presenter] = usePresenter(() => new ProfilePresenter(navigation));
    const [confirmLogout, setConfirmLogout] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const session = useSyncExternalStore(AuthStore.subscribe, AuthStore.getState, AuthStore.getState);

    const [cachedAvatarUrl, setCachedAvatarUrl] = useState(globalAvatarUrlCache);

    // FIX 1: Fetch the true user data from /api/auth/me on mount.
    // This ensures the avatar URL is always present in AuthStore.
    useEffect(() => {
        const fetchMe = async () => {
            const token = AuthStore.getState().accessToken;
            if (!token) return;
            try {
                const res = await fetch(`${API_URL}/api/auth/me`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const json = await res.json().catch(() => null);
                if (res.ok && json && json.data && json.data.user) {
                    const u = json.data.user;
                    if (u.avatarUrl) {
                        globalAvatarUrlCache = u.avatarUrl;
                        setCachedAvatarUrl(u.avatarUrl);
                    }
                    await AuthStore.setUser(u);
                }
            } catch (e) {}
        };
        fetchMe();
    }, []);

    // FIX 2: Safely merge presenter data without overwriting the avatar URL
    useEffect(() => {
        if (state.data && state.data.user && state.data.user.id) {
            const currentUser = AuthStore.getState().user || {};
            const updatedUser = { ...currentUser, ...state.data.user };

            // Preserve the avatar URL if the new data is missing it
            if (!updatedUser.avatarUrl) {
                updatedUser.avatarUrl = currentUser.avatarUrl || cachedAvatarUrl || globalAvatarUrlCache;
            }
            if (updatedUser.avatarUrl) {
                globalAvatarUrlCache = updatedUser.avatarUrl;
                setCachedAvatarUrl(updatedUser.avatarUrl);
            }

            AuthStore.setUser(updatedUser);
        }
    }, [state.data]);

    const baseUser = (state.data && state.data.user) || session.user || {};
    const user = { ...baseUser, avatarUrl: baseUser.avatarUrl || cachedAvatarUrl || globalAvatarUrlCache };

    useFocusEffect(useCallback(() => {
        presenter.load();
    }, [presenter]));

    const showAvatarOptions = useCallback(() => {
        if (uploadingAvatar) return;
        tapLight();

        Alert.alert(
            "Change Profile Picture",
            "Choose a photo source",
            [
                { text: "Take Photo", onPress: () => pickAvatar('camera') },
                { text: "Choose from Library", onPress: () => pickAvatar('library') },
                { text: "Cancel", style: "cancel" }
            ],
            { cancelable: true }
        );
    }, [uploadingAvatar]);

    const pickAvatar = useCallback(async (source) => {
        try {
            let permission;
            if (source === 'camera') {
                permission = await ImagePicker.requestCameraPermissionsAsync();
            } else {
                permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            }

            if (!permission || !permission.granted) {
                Alert.alert('Permission needed', `Allow ${source === 'camera' ? 'camera' : 'photo library'} access to pick a profile picture.`);
                return;
            }

            let picked;
            const options = { quality: 0.7, copyToCacheDirectory: true };

            if (source === 'camera') {
                picked = await ImagePicker.launchCameraAsync(options);
            } else {
                picked = await ImagePicker.launchImageLibraryAsync(options);
            }

            if (!picked || picked.canceled || !picked.assets || picked.assets.length === 0) return;
            const asset = picked.assets[0];

            setUploadingAvatar(true);
            const token = AuthStore.getState().accessToken;

            const uploadResult = await FileSystem.uploadAsync(`${API_URL}/api/profile/avatar`, asset.uri, {
                httpMethod: 'POST',
                uploadType: FileSystem.FileSystemUploadType.MULTIPART,
                fieldName: 'file',
                mimeType: asset.mimeType || 'image/jpeg',
                headers: {
                    'Accept': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });

            let payload = null;
            try {
                payload = JSON.parse(uploadResult.body);
            } catch (e) {}

            if (uploadResult.status < 200 || uploadResult.status >= 300 || (payload && payload.ok === false)) {
                const err = (payload && payload.error) || {};
                throw new Error(err.message || `Avatar upload failed (Status: ${uploadResult.status})`);
            }

            // Refresh User Data after upload
            const meRes = await fetch(`${API_URL}/api/auth/me`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const me = await meRes.json().catch(() => null);
            if (meRes.ok && me && me.ok !== false && me.data && me.data.user) {
                if (me.data.user.avatarUrl) {
                    globalAvatarUrlCache = me.data.user.avatarUrl;
                    setCachedAvatarUrl(me.data.user.avatarUrl);
                }
                await AuthStore.setUser(me.data.user);
            }
        } catch (e) {
            console.warn('Avatar Upload Error:', e);
            Alert.alert('Avatar', (e && e.message) || 'Avatar upload failed. Please try again.');
        } finally {
            setUploadingAvatar(false);
        }
    }, []);

    return (
        <Screen title="Profile" eyebrow="Your standing in the vault" loading={state.status === 'loading' && !user.id}>
            <View style={styles.head}>
                <Pressable onPress={showAvatarOptions} disabled={uploadingAvatar} style={styles.avatarSlot}>
                    <Avatar name={user.fullName} size={62} user={user} />
                    {uploadingAvatar ? (
                        <View style={styles.avatarBusy} pointerEvents="none">
                            <ActivityIndicator color="#fff" />
                        </View>
                    ) : null}
                </Pressable>
                <View style={{ flex: 1, marginLeft: spacing(3) }}>
                    <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">{user.fullName || 'Member'}</Text>
                    <Text style={type.caption} numberOfLines={1} ellipsizeMode="tail">{user.email}</Text>
                    <View style={{ flexDirection: 'row', marginTop: spacing(2), flexWrap: 'wrap', alignItems: 'center' }}>
                        <StampBadge status="info" label={roleLabel(user.role)} tone={roleTone(user.role)} small />
                        {user.orgName ? <StampBadge status="info" label={user.orgName} tone="slate" small style={{ marginLeft: spacing(2), maxWidth: '60%' }} /> : null}
                    </View>
                </View>
            </View>

            <AppCard style={{ marginTop: spacing(4), padding: 0 }}>
                <ListItem title="Email verification" value right={<StampBadge status={user.emailVerified ? 'verified' : 'pending'} label={user.emailVerified ? 'Verified' : 'Pending'} small />} />
                <ListItem title="Two-factor (MFA)" value right={<StampBadge status={user.mfaEnabled ? 'active' : 'info'} label={user.mfaEnabled ? 'Enabled' : 'Off'} small />} />
                <ListItem title="Member since" value right={<Text style={type.caption}>{formatDate(user.createdAt)}</Text>} last />
            </AppCard>

            <AppCard style={{ marginTop: spacing(3), padding: 0 }}>
                <ListItem title="Edit profile" onPress={() => navigation.navigate('EditProfile')} />
                <ListItem title="Change password" onPress={() => navigation.navigate('ChangePassword')} />
                <ListItem title="Security & sessions" onPress={() => navigation.navigate('Security')} />
                <ListItem title="Notification preferences" onPress={() => navigation.navigate('NotificationPrefs')} />
                <ListItem title="Help & FAQ" onPress={() => navigation.navigate('Help')} last />
            </AppCard>

            {user.role === 'admin' || user.role === 'org_manager' ? (
                <AppCard style={{ marginTop: spacing(3), padding: 0 }}>
                    {user.role === 'admin' ? (
                        <ListItem title="Admin console" subtitle="Registrar stewardship of the platform" onPress={() => navigation.navigate('AdminStack')} />
                    ) : null}
                    <ListItem
                        title="Organisation"
                        subtitle="Roster, stats and invitations"
                        onPress={() => navigation.navigate('OrgStack')}
                        last={user.role !== 'admin'}
                    />
                </AppCard>
            ) : null}

            <AppButton label="Sign out" variant="coral" onPress={() => setConfirmLogout(true)} style={{ marginTop: spacing(5) }} />
            <Text style={[type.caption, { textAlign: 'center', marginTop: spacing(3) }]}>
                Signing out revokes your refresh token on the server.
            </Text>

            <ConfirmDialog
                visible={confirmLogout}
                title="Sign out?"
                message="Your vault stays sealed. You can sign back in at any time."
                confirmLabel="Sign out"
                danger
                onCancel={() => setConfirmLogout(false)}
                onConfirm={() => {
                    setConfirmLogout(false);
                    presenter.logout();
                }}
            />
        </Screen>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    head: { flexDirection: 'row', alignItems: 'center', marginTop: spacing(2) },
    avatarSlot: { position: 'relative' },
    avatarBusy: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', borderRadius: 31, backgroundColor: 'rgba(23,23,23,0.45)' },
    name: { fontFamily: SERIF, fontSize: 20, fontWeight: '700', color: palette.ink, marginBottom: 2 },
});