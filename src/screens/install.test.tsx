import { render, screen, fireEvent, cleanup } from '@testing-library/preact';
import { InstallHint, shouldShowInstallHint } from './InstallHint';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36';

beforeEach(() => localStorage.clear());

test('shown on iPhone Safari when not installed', () => {
  expect(shouldShowInstallHint(IPHONE, false)).toBe(true);
  expect(shouldShowInstallHint(IPHONE, true)).toBe(false);
  expect(shouldShowInstallHint(DESKTOP, false)).toBe(false);
});

test('hint text, voice tip, and dismissal is remembered', () => {
  render(<InstallHint ua={IPHONE} standalone={false} />);
  expect(screen.getByText(/Tap Share → Add to Home Screen to use offline\./)).toBeTruthy();
  expect(screen.getByText(/Enhanced/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
  expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
  cleanup();
  render(<InstallHint ua={IPHONE} standalone={false} />);
  expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
});
