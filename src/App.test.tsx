import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { THEME_STORAGE_KEY } from './lib/theme';

vi.mock('./scene/webglSupport', () => ({
  isWebGLAvailable: () => false,
}));

beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }

  if (typeof ResizeObserver === 'undefined') {
    vi.stubGlobal(
      'ResizeObserver',
      class MockResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  }
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.dataset.theme = 'dark';
  document.head
    .querySelectorAll('meta[name="color-scheme"], meta[name="theme-color"]')
    .forEach((node) => node.remove());
});

describe('App editorial RF interactive essay', () => {
  it('renders semantic landmarks, single h1, roadmap, and all chapters', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(
      7,
    );
    expect(screen.getAllByText('TL;DR')).toHaveLength(6);
  });

  it('updates live physics readouts when switching band to 2.4 GHz and toggling PTT', () => {
    render(<App />);

    const shfButtons = screen.getAllByRole('button', { name: /2\.4 GHz/i });
    fireEvent.click(shfButtons[0]);

    expect(screen.getAllByText('3.1 cm').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('2.437 GHz').length).toBeGreaterThanOrEqual(1);

    const pttButton = screen.getByRole('button', { name: 'Release PTT' });
    fireEvent.click(pttButton);

    expect(
      screen.getAllByRole('button', { name: 'Key Up Radio' }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Standby/i).length).toBeGreaterThanOrEqual(1);
  });

  it('updates Chapter 04 ITU-R P.526 diffraction status and Chapter 06 Direct Simplex vs Via Repeater', () => {
    render(<App />);

    const ridgeSlider = screen.getByLabelText('Central Ridge Offset');
    fireEvent.change(ridgeSlider, { target: { value: '60' } });
    expect(screen.getByText('LOS Obstructed')).toBeTruthy();

    const directBtn = screen.getByRole('button', { name: 'Direct Simplex' });
    fireEvent.click(directBtn);
    expect(screen.getByText('Squelch: CLOSED')).toBeTruthy();

    const repeaterBtn = screen.getByRole('button', { name: 'Via Repeater' });
    fireEvent.click(repeaterBtn);
    expect(screen.getByText('Squelch: OPEN')).toBeTruthy();

    const summary = screen.getByText('Engineering Notes & Stack');
    fireEvent.click(summary);
    expect(
      screen.getByText(/Procedural React Three Fiber inline stages/i),
    ).toBeTruthy();
  });

  it('defaults to dark theme and toggles cleanly to light via header control and shortcut D', () => {
    render(<App />);

    const getMeta = () =>
      document.head.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getMeta()?.content).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    const toLightBtn = screen.getByRole('button', {
      name: 'Switch to light theme',
    });
    fireEvent.click(toLightBtn);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(getMeta()?.content).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    const toDarkBtn = screen.getByRole('button', {
      name: 'Switch to dark theme',
    });
    fireEvent.click(toDarkBtn);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getMeta()?.content).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    fireEvent.keyDown(window, { key: 'd' });
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    ).toBeTruthy();
  });

  it('renders ChapterRail telemetry and stays synchronized when switching band or toggling transmit', () => {
    render(<App />);

    const railAside = screen.getByLabelText('RF telemetry and chapter index');
    expect(railAside).toBeTruthy();
    expect(
      within(railAside).getByRole('navigation', { name: 'Monograph sections' }),
    ).toBeTruthy();
    expect(within(railAside).getByText('146.520 MHz')).toBeTruthy();
    expect(within(railAside).getByText('TX ACTIVE')).toBeTruthy();

    const railShfBtn = within(railAside).getByRole('button', {
      name: 'Select 2.4 GHz SHF band',
    });
    fireEvent.click(railShfBtn);

    expect(railShfBtn.getAttribute('aria-pressed')).toBe('true');
    expect(within(railAside).getByText('2.437 GHz')).toBeTruthy();
    expect(screen.getAllByText('3.1 cm').length).toBeGreaterThanOrEqual(1);

    const railPttBtn = within(railAside).getByRole('button', {
      name: 'Toggle transmit carrier',
    });
    fireEvent.click(railPttBtn);

    expect(railPttBtn.getAttribute('aria-pressed')).toBe('false');
    expect(within(railAside).getByText('TX STANDBY')).toBeTruthy();
    expect(within(railAside).getByText('Standby')).toBeTruthy();
    expect(within(railAside).getByText('S0')).toBeTruthy();
    expect(
      screen.getAllByRole('button', { name: 'Key Up Radio' }).length,
    ).toBeGreaterThanOrEqual(1);
  });
});
