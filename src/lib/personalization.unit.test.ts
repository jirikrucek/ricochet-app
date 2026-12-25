// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { readDecision, saveDecision } from './personalization';

it('remembers the decision alone and treats unknown values as undecided', () => {
  saveDecision('accepted');
  expect(localStorage.getItem('personalization')).toBe('accepted');
  localStorage.setItem('personalization', 'true');
  expect(readDecision()).toBeNull();
  localStorage.clear();
});
