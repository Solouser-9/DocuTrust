import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider, useTheme } from './src/core/theme/ThemeProvider';
import RootNavigator from './src/navigation/RootNavigator';
import Toast from './src/components/Toast';
import { AuthStore } from './src/core/store/AuthStore';

// Keep the native splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

// Shell sits inside ThemeProvider so the status bar chrome follows the same
// scheme as the rest of the app (light text on dark backgrounds).
function Shell() {
    const { palette, scheme } = useTheme();
    return (
        <>
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} backgroundColor={palette.parchment} />
            <RootNavigator />
            <Toast />
        </>
    );
}

export default function App() {
    useEffect(() => {
        async function prepare() {
            try {
                await AuthStore.hydrate();
            } catch (error) {
                console.error(`Unable to restore the saved session: ${error}`);
            } finally {
                setTimeout(() => {
                    SplashScreen.hideAsync();
                }, 500);
            }
        }

        // The 'void' keyword tells the IDE to stop complaining about the promise
        void prepare();
    }, []);

    return (
        <SafeAreaProvider>
            <ThemeProvider>
                <Shell />
            </ThemeProvider>
        </SafeAreaProvider>
    );
}
