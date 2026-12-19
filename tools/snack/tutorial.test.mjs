import test from 'node:test';
import assert from 'node:assert/strict';
import { tutorialSource } from '../../src/ui/tutorialSource.js';

test('the current language determines the Mux playback ID', () => {
  for (const id of ['testEn123', 'testNe456']) {
    assert.equal(tutorialSource('https://player.mux.com/' + id + '?autoplay=true&title=false'),
      'https://stream.mux.com/' + id + '.m3u8');
  }
  assert.equal(tutorialSource('https://player.mux.com/abc/?playback-token=test&muted=false'),
    'https://stream.mux.com/abc.m3u8?token=test');
});

test('direct media works, invalid and unrecognized embeds are never sent to the player', () => {
  for (const link of ['https://example.org/movie.mp4?test=1', 'https://example.org/live.m3u8']) {
    assert.equal(tutorialSource(link), link);
  }
  for (const link of [null, '', 'invalid', 'https://player.mux.com/', 'https://player.mux.com.invalid/abc',
    'https://player.mux.com/multiple/parts', 'http://example.org/movie.mp4']) {
    assert.equal(tutorialSource(link), null);
  }
});
