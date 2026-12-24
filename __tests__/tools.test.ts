import { RESET_MS, breathAt, formatClock, shiftClock, smsLink } from '../src/lib/tools';

describe('tools', () => {
  it('moves and formats bedtimes across midnight', () => {
    expect(formatClock(22 * 60 + 30)).toBe('10:30 pm');
    expect(formatClock(shiftClock(23 * 60 + 45, 15))).toBe('12:00 am');
    expect(formatClock(shiftClock(0, -15))).toBe('11:45 pm');
    expect(formatClock(12 * 60 + 5)).toBe('12:05 pm');
  });
  it('escapes the text message', () => {
    expect(smsLink('Hi & bye? 50%')).toBe('sms:?body=Hi%20%26%20bye%3F%2050%25');
  });
  it('breathes in for 4 seconds, out for 6, and ends after 2 minutes on a full breath', () => {
    expect(breathAt(0)).toEqual({ phase: 'in', secondsLeft: 120 });
    expect(breathAt(4000).phase).toBe('out');
    expect(breathAt(10000).phase).toBe('in');
    expect(breathAt(RESET_MS - 1)).toEqual({ phase: 'out', secondsLeft: 1 });
    expect(breathAt(RESET_MS)).toEqual({ phase: 'done', secondsLeft: 0 });
  });
});
