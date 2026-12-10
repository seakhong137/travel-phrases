import { render, screen } from '@testing-library/preact';
import { App } from './App';

test('renders app title', () => {
  render(<App />);
  expect(screen.getByText('Travel Phrases')).toBeTruthy();
});
