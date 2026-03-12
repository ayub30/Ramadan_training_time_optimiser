/**
 * RED tests for SlotCard component (REQ-U4).
 * Imports from a path that does not yet exist.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import SlotCard from '../../src/components/SlotCard';

describe('SlotCard', () => {
  const mockOnDismiss = jest.fn();

  beforeEach(() => {
    mockOnDismiss.mockClear();
  });

  const defaultProps = {
    score: 0.82,
    summary: 'Your body is well-rested and hydrated. A great time to train.',
    hour: 6,
    onDismiss: mockOnDismiss,
  };

  it('renders score as a percentage', () => {
    const { getByTestId } = render(<SlotCard {...defaultProps} />);
    const scoreEl = getByTestId('slot-score');
    expect(scoreEl.props.children).toContain('82');
  });

  it('renders the natural language summary text', () => {
    const { getByText } = render(<SlotCard {...defaultProps} />);
    expect(getByText(defaultProps.summary)).toBeTruthy();
  });

  it('calls onDismiss when dismissed', () => {
    const { getByTestId } = render(<SlotCard {...defaultProps} />);
    fireEvent.press(getByTestId('btn-dismiss'));
    expect(mockOnDismiss).toHaveBeenCalledTimes(1);
  });
});
