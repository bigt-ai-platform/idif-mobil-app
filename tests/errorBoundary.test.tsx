/**
 * The fallback screen must still render when a child throws, and the crash must
 * reach the crash reporter (the local log alone is not actionable).
 */
import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

const mockCaptureCrash = jest.fn().mockResolvedValue(undefined);
jest.mock('@/services/crashReporter', () => ({
  captureCrash: (...args: unknown[]) => mockCaptureCrash(...args),
}));
jest.mock('lucide-react-native', () => ({
  AlertTriangle: () => null,
  RefreshCw: () => null,
}));

import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

function Boom(): React.JSX.Element {
  throw new Error('render boom');
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    mockCaptureCrash.mockClear();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the fallback screen and reports the crash', () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Restart')).toBeTruthy();
    expect(mockCaptureCrash).toHaveBeenCalledWith(
      expect.any(Error),
      'error-boundary',
      expect.objectContaining({ componentStack: expect.any(String) }),
    );
  });

  it('renders children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <Text>healthy content</Text>
      </ErrorBoundary>,
    );
    expect(screen.getByText('healthy content')).toBeTruthy();
  });
});
