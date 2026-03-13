/**
 * RED tests for SunDial component (REQ-U3).
 * Imports from a path that does not yet exist.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import SunDial from '../../src/components/SunDial';

const scores24 = Array.from({ length: 24 }, (_, i) => i / 24);

describe('SunDial', () => {
  it('renders 24 DialSegment children when given 24 scores', () => {
    const { getAllByTestId } = render(
      <SunDial
        scores={scores24}
        selectedSlot={0}
        healthDenied={false}
        onSlotPress={() => {}}
      />
    );
    expect(getAllByTestId('dial-segment')).toHaveLength(24);
  });

  it('highlights the selected slot', () => {
    const { getAllByTestId } = render(
      <SunDial
        scores={scores24}
        selectedSlot={5}
        healthDenied={false}
        onSlotPress={() => {}}
      />
    );
    const segments = getAllByTestId('dial-segment');
    expect(segments[5].props.accessibilityState?.selected).toBe(true);
  });

  it('shows dimmed state when healthDenied=true', () => {
    const { getByTestId } = render(
      <SunDial
        scores={scores24}
        selectedSlot={0}
        healthDenied={true}
        onSlotPress={() => {}}
      />
    );
    expect(getByTestId('sun-dial-dimmed')).toBeTruthy();
  });
});
