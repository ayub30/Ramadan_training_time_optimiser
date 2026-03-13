/**
 * RED tests for OnboardingSheet component (REQ-U2).
 * Imports from a path that does not yet exist.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import OnboardingSheet from '../../src/components/OnboardingSheet';

describe('OnboardingSheet', () => {
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  it('renders when visible=true', () => {
    const { getByTestId } = render(
      <OnboardingSheet
        visible={true}
        onSubmit={mockOnSubmit}
      />
    );
    expect(getByTestId('onboarding-sheet')).toBeTruthy();
  });

  it('does not render content when visible=false', () => {
    const { queryByTestId } = render(
      <OnboardingSheet
        visible={false}
        onSubmit={mockOnSubmit}
      />
    );
    expect(queryByTestId('onboarding-sheet')).toBeNull();
  });

  it('calls onSubmit with { suhoorCarb, waterIntake } when confirmed', () => {
    const { getByTestId } = render(
      <OnboardingSheet
        visible={true}
        onSubmit={mockOnSubmit}
      />
    );
    fireEvent.changeText(getByTestId('input-suhoor-carb'), '60');
    fireEvent.changeText(getByTestId('input-water-intake'), '2.5');
    fireEvent.press(getByTestId('btn-confirm'));
    expect(mockOnSubmit).toHaveBeenCalledWith({ suhoorCarb: 60, waterIntake: 2.5 });
  });
});
