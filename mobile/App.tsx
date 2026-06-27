import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/context/AuthContext';
import RootNavigator from './src/navigation';
import { lightTheme, darkTheme } from './src/theme';

const queryClient = new QueryClient();

export default function App() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? darkTheme : lightTheme;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PaperProvider theme={theme}>
          <StatusBar 
            barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'} 
            backgroundColor={theme.colors.background} 
          />
          <RootNavigator />
        </PaperProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
