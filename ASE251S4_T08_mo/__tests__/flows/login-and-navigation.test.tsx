import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react-native';
import RootLayout from '../../app/_layout';
import { authService, notificationService } from '../../services';
import * as SplashScreen from 'expo-splash-screen';
import type { NotificationNavigationData } from '../../services';
import type { SessionUser } from '../../types';

const mockPush = jest.fn();
const mockRemoveSubscription = jest.fn();

jest.mock('expo-router', () => {
  const ReactLib = require('react') as typeof import('react');
  type ReactNode = import('react').ReactNode;
  const { Text } = require('react-native') as typeof import('react-native');
  const StackComponent = ({ children }: { children?: ReactNode }) =>
    ReactLib.createElement(ReactLib.Fragment, null, children);
  StackComponent.Protected = ({
    guard,
    children,
  }: {
    guard: boolean;
    children?: ReactNode;
  }) => (guard ? children : null);
  StackComponent.Screen = ({ name }: { name: string }) =>
    ReactLib.createElement(Text, null, `${name}-screen`);

  return {
    useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }),
    Stack: StackComponent,
  };
});

jest.mock('../../services', () => ({
  authService: {
    loadSession: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
  },
  notificationService: {
    addResponseListener: jest.fn(),
  },
}));

const mockAuthService = authService as jest.Mocked<typeof authService>;
const mockNotificationService = notificationService as jest.Mocked<typeof notificationService>;

const user: SessionUser = {
  id: 'u-1',
  name: 'Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
};

describe('Login and navigation flow', () => {
  let responseHandler: ((data: NotificationNavigationData) => void) | undefined;

  afterEach(async () => {
    await cleanup();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    responseHandler = undefined;
    mockAuthService.loadSession.mockResolvedValue(null);
    mockNotificationService.addResponseListener.mockImplementation((handler) => {
      responseHandler = handler;
      return mockRemoveSubscription;
    });
  });

  it('shows the login route when session restore finds no valid session', async () => {
    await render(<RootLayout />);

    await waitFor(() => expect(screen.getByText('login-screen')).toBeTruthy());
    expect(screen.queryByText('(tabs)-screen')).toBeNull();
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
  });

  it('shows the protected tabs route after a valid session is restored', async () => {
    mockAuthService.loadSession.mockResolvedValue(user);

    await render(<RootLayout />);

    await waitFor(() => expect(screen.getByText('(tabs)-screen')).toBeTruthy());
    expect(screen.queryByText('login-screen')).toBeNull();
    expect(mockNotificationService.addResponseListener).toHaveBeenCalled();
  });

  it('navigates from a notification tap and removes the listener on unmount', async () => {
    mockAuthService.loadSession.mockResolvedValue(user);

    const { unmount } = await render(<RootLayout />);
    await waitFor(() => expect(responseHandler).toBeDefined());

    await act(async () => {
      responseHandler?.({ type: 'EXPIRY_WARNING', agrochemicalId: 'agro-7' });
    });

    expect(mockPush).toHaveBeenCalledWith('/(tabs)/agrochemicals?agrochemicalId=agro-7');

    await unmount();
    await waitFor(() => expect(mockRemoveSubscription).toHaveBeenCalled());
  });

  it('does not register a notification listener before the user is authenticated', async () => {
    await render(<RootLayout />);

    await waitFor(() => expect(screen.getByText('login-screen')).toBeTruthy());
    expect(mockNotificationService.addResponseListener).not.toHaveBeenCalled();
  });
});
