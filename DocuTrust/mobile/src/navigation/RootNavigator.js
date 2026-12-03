import React, { useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { spacing } from '../core/theme/spacing';
import { AuthStore } from '../core/store/AuthStore';
import { SCREEN_REGISTRY } from '../screens';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const linking = {
    prefixes: ['docutrust://'],
    config: { screens: { PublicVerify: 'verify/:token' } },
};

// Per-scheme navigator chrome: build from the active palette so the whole
// navigation shell (backgrounds, cards, borders) follows dark mode.
const makeScreenOptions = (palette) => ({ headerShown: false, contentStyle: { backgroundColor: palette.parchment } });

// Tab icons come from @expo/vector-icons, which ships bundled with Expo —
// no additional dependency. Filled glyph while focused, outline otherwise.
const TAB_ICONS = {
    vault: { filled: 'folder', outline: 'folder-outline' },
    shares: { filled: 'share-social', outline: 'share-social-outline' },
    alerts: { filled: 'notifications', outline: 'notifications-outline' },
    profile: { filled: 'person', outline: 'person-outline' },
};

function TabIcon({ variant, focused }) {
    const { palette } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const names = TAB_ICONS[variant] || TAB_ICONS.profile;
    return (
        <View style={[styles.tabIconContainer, focused && styles.tabIconFocused]}>
            <Ionicons name={focused ? names.filled : names.outline} size={22} color={focused ? palette.amber : palette.slate} />
        </View>
    );
}

function VaultStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="Dashboard" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="Dashboard" component={SCREEN_REGISTRY.Dashboard.component} />
            <Stack.Screen name="Documents" component={SCREEN_REGISTRY.Documents.component} />
            <Stack.Screen name="Folders" component={SCREEN_REGISTRY.Folders.component} />
            <Stack.Screen name="Expiring" component={SCREEN_REGISTRY.Expiring.component} />
            <Stack.Screen name="Trash" component={SCREEN_REGISTRY.Trash.component} />
            <Stack.Screen name="DocumentDetail" component={SCREEN_REGISTRY.DocumentDetail.component} />
            <Stack.Screen name="FolderDetail" component={SCREEN_REGISTRY.FolderDetail.component} />
            <Stack.Screen name="UploadDocument" component={SCREEN_REGISTRY.UploadDocument.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="EditDocument" component={SCREEN_REGISTRY.EditDocument.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Versions" component={SCREEN_REGISTRY.Versions.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="History" component={SCREEN_REGISTRY.History.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Search" component={SCREEN_REGISTRY.Search.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="CreateVerification" component={SCREEN_REGISTRY.CreateVerification.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="VerificationDetail" component={SCREEN_REGISTRY.VerificationDetail.component} />
            <Stack.Screen name="VerificationRequests" component={SCREEN_REGISTRY.VerificationRequests.component} />

            {/* FIXED: Added CreateShare and ShareDetail here so the Share button works from Document Detail */}
            <Stack.Screen name="CreateShare" component={SCREEN_REGISTRY.CreateShare.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ShareDetail" component={SCREEN_REGISTRY.ShareDetail.component} />
        </Stack.Navigator>
    );
}

function SharesStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="SharesMain" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="SharesMain" component={SCREEN_REGISTRY.Shares.component} />
            <Stack.Screen name="CreateShare" component={SCREEN_REGISTRY.CreateShare.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ShareDetail" component={SCREEN_REGISTRY.ShareDetail.component} />
        </Stack.Navigator>
    );
}

function AlertsStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="Notifications" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="Notifications" component={SCREEN_REGISTRY.Notifications.component} />
            <Stack.Screen name="NotificationPrefs" component={SCREEN_REGISTRY.NotificationPrefs.component} options={{ presentation: 'modal' }} />
            {/* Notification taps deep-link into these (model.js routeFor); bare-name
                navigation from this tab needs them mounted here (same pattern as
                CreateShare/ShareDetail in VaultStack). */}
            <Stack.Screen name="DocumentDetail" component={SCREEN_REGISTRY.DocumentDetail.component} />
            <Stack.Screen name="ShareDetail" component={SCREEN_REGISTRY.ShareDetail.component} />
            <Stack.Screen name="VerificationDetail" component={SCREEN_REGISTRY.VerificationDetail.component} />
            <Stack.Screen name="AdminReviewDetail" component={SCREEN_REGISTRY.AdminReviewDetail.component} />
        </Stack.Navigator>
    );
}

function ProfileStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="ProfileMain" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="ProfileMain" component={SCREEN_REGISTRY.Profile.component} />
            <Stack.Screen name="EditProfile" component={SCREEN_REGISTRY.EditProfile.component} />
            <Stack.Screen name="ChangePassword" component={SCREEN_REGISTRY.ChangePassword.component} />
            <Stack.Screen name="Security" component={SCREEN_REGISTRY.Security.component} />
            <Stack.Screen name="NotificationPrefs" component={SCREEN_REGISTRY.NotificationPrefs.component} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Help" component={SCREEN_REGISTRY.Help.component} />
        </Stack.Navigator>
    );
}

function MainTabs() {
    const { palette } = useTheme();
    const insets = useSafeAreaInsets();
    return (
        <Tabs.Navigator
            initialRouteName="Vault"
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: palette.amber,
                tabBarInactiveTintColor: palette.slate,
                tabBarButton: (props) => <TouchableOpacity {...props} activeOpacity={0.8} style={props.style} />,
                tabBarStyle: {
                    backgroundColor: palette.paper,
                    borderTopColor: palette.line,
                    height: 64 + insets.bottom,
                    paddingTop: 8,
                    paddingBottom: Math.max(insets.bottom, 8),
                    borderTopWidth: 1,
                    elevation: 0,
                    shadowOpacity: 0,
                },
                tabBarLabelStyle: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3, marginTop: 4 },
            }}
        >
            <Tabs.Screen name="Vault" component={VaultStack} options={{ tabBarIcon: ({ focused }) => <TabIcon variant="vault" focused={focused} /> }} />
            <Tabs.Screen name="Shares" component={SharesStack} options={{ tabBarIcon: ({ focused }) => <TabIcon variant="shares" focused={focused} /> }} />
            <Tabs.Screen name="Alerts" component={AlertsStack} options={{ tabBarIcon: ({ focused }) => <TabIcon variant="alerts" focused={focused} /> }} />
            <Tabs.Screen name="Profile" component={ProfileStack} options={{ tabBarIcon: ({ focused }) => <TabIcon variant="profile" focused={focused} /> }} />
        </Tabs.Navigator>
    );
}

function AdminStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="AdminDashboard" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="AdminDashboard" component={SCREEN_REGISTRY.AdminDashboard.component} />
            <Stack.Screen name="AdminReviewQueue" component={SCREEN_REGISTRY.AdminReviewQueue.component} />
            <Stack.Screen name="AdminReviewDetail" component={SCREEN_REGISTRY.AdminReviewDetail.component} />
            <Stack.Screen name="AdminUsers" component={SCREEN_REGISTRY.AdminUsers.component} />
            <Stack.Screen name="AdminUserDetail" component={SCREEN_REGISTRY.AdminUserDetail.component} />
            <Stack.Screen name="AdminAuditLogs" component={SCREEN_REGISTRY.AdminAuditLogs.component} />
            <Stack.Screen name="AdminDocuments" component={SCREEN_REGISTRY.AdminDocuments.component} />
        </Stack.Navigator>
    );
}

function OrgStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="Org" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="Org" component={SCREEN_REGISTRY.Org.component} />
            <Stack.Screen name="TeamMembers" component={SCREEN_REGISTRY.TeamMembers.component} />
            <Stack.Screen name="InviteMember" component={SCREEN_REGISTRY.InviteMember.component} />
        </Stack.Navigator>
    );
}

function AuthStack() {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="Onboarding" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="Onboarding" component={SCREEN_REGISTRY.Onboarding.component} />
            <Stack.Screen name="Login" component={SCREEN_REGISTRY.Login.component} />
            <Stack.Screen name="Register" component={SCREEN_REGISTRY.Register.component} />
            <Stack.Screen name="AcceptInvite" component={SCREEN_REGISTRY.AcceptInvite.component} />
            <Stack.Screen name="VerifyOtp" component={SCREEN_REGISTRY.VerifyOtp.component} />
            <Stack.Screen name="VerifyEmail" component={SCREEN_REGISTRY.VerifyEmail.component} />
            <Stack.Screen name="ForgotPassword" component={SCREEN_REGISTRY.ForgotPassword.component} />
            <Stack.Screen name="ResetPassword" component={SCREEN_REGISTRY.ResetPassword.component} />
            <Stack.Screen name="Mfa" component={SCREEN_REGISTRY.Mfa.component} />
            {/* Public proof screens: deep links must resolve while signed out too */}
            <Stack.Screen name="PublicVerify" component={SCREEN_REGISTRY.PublicVerify.component} />
            <Stack.Screen name="PublicVerifyResult" component={SCREEN_REGISTRY.PublicVerifyResult.component} />
        </Stack.Navigator>
    );
}

function MainStack({ isAdmin, isManager }) {
    const { palette } = useTheme();
    return (
        <Stack.Navigator initialRouteName="Tabs" screenOptions={makeScreenOptions(palette)}>
            <Stack.Screen name="Tabs" component={MainTabs} />
            <Stack.Screen name="PublicVerify" component={SCREEN_REGISTRY.PublicVerify.component} />
            <Stack.Screen name="PublicVerifyResult" component={SCREEN_REGISTRY.PublicVerifyResult.component} />
            {isAdmin ? <Stack.Screen name="AdminStack" component={AdminStack} /> : null}
            {isManager ? <Stack.Screen name="OrgStack" component={OrgStack} /> : null}
        </Stack.Navigator>
    );
}

function useAuthSession() {
    return useSyncExternalStore(AuthStore.subscribe, AuthStore.getState, AuthStore.getState);
}

export default function RootNavigator() {
    const { palette, scheme } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const { hydrated, user } = useAuthSession();
    const SplashScreen = SCREEN_REGISTRY.Splash.component;
    const isAdmin = !!(user && user.role === 'admin');
    const isManager = !!(user && (user.role === 'admin' || user.role === 'org_manager'));

    // NavigationContainer theme derived from the active scheme: base presets
    // per scheme, then override every colour with our palette keys.
    const navTheme = useMemo(() => {
        const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
        return {
            ...base,
            dark: scheme === 'dark',
            colors: {
                ...base.colors,
                background: palette.parchment,
                primary: palette.ink,
                card: palette.paper,
                border: palette.line,
                text: palette.ink,
                notification: palette.amber,
            },
        };
    }, [scheme, palette]);

    if (!hydrated) return <SplashScreen />;

    return (
        <NavigationContainer theme={navTheme} linking={linking}>
            {user ? <MainStack isAdmin={isAdmin} isManager={isManager} /> : <AuthStack />}
        </NavigationContainer>
    );
}

const makeStyles = (palette) => StyleSheet.create({
    tabIconContainer: { width: 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    tabIconFocused: { backgroundColor: palette.cream },
});
