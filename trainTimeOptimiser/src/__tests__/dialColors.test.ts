/**
 * RED tests for score-to-colour mapping utility (REQ-U3).
 * Imports from a path that does not yet exist.
 */
import { getDialColor } from '../../src/utils/dialColors';

describe('getDialColor', () => {
  it('returns #4CAF50 (green) when score >= 0.7', () => {
    expect(getDialColor(0.7)).toBe('#4CAF50');
    expect(getDialColor(0.85)).toBe('#4CAF50');
    expect(getDialColor(1.0)).toBe('#4CAF50');
  });

  it('returns #FFC107 (amber) when score is between 0.4 and 0.69 inclusive', () => {
    expect(getDialColor(0.4)).toBe('#FFC107');
    expect(getDialColor(0.55)).toBe('#FFC107');
    expect(getDialColor(0.69)).toBe('#FFC107');
  });

  it('returns #F44336 (red) when score < 0.4', () => {
    expect(getDialColor(0.0)).toBe('#F44336');
    expect(getDialColor(0.2)).toBe('#F44336');
    expect(getDialColor(0.39)).toBe('#F44336');
  });
});
