import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createExample, editScenes, getExportPlan, getFrame, makeSrt, readProject, timeline } from '../public/story.mjs';

test('the four scenes switch at exact scene and reveal boundaries', () => {
  const project = createExample();
  assert.deepEqual(timeline(project).map(({ start, end }) => [start, end]), [[0, 5], [5, 10], [10, 17], [17, 22]]);
  assert.equal(getFrame(project, 5).clip.index, 1);
  assert.equal(getFrame(project, 12.99).shown, false);
  assert.equal(getFrame(project, 13).shown, true);
  assert.equal(getFrame(project, 100).clip.index, 3);
});

test('editable projects round-trip and unknown input fields are dropped', () => {
  const project = createExample();
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(project))), project);
  const input = structuredClone(project);
  input.scenes[0].script = 'unexpected input';
  assert.deepEqual(readProject(input), project);
});

test('bad import values are rejected before reaching preview or links', () => {
  for (const patch of [{ cue: 8 }, { duration: 2.17 }, { visual: 'toString' }, { source: 'javascript:alert(1)' },
    { source: 'https://user:pass@example.com' }, { caption: 'a'.repeat(111) }]) {
    const example = createExample();
    Object.assign(example.scenes[0], patch);
    assert.throws(() => readProject(example));
  }
});

test('SRT cues match reveal frames and track scene length changes', () => {
  const project = createExample();
  project.scenes[0].duration = 6.5;
  project.scenes[2].cue = 5;
  assert.match(makeSrt(project), /00:00:16,500 --> 00:00:18,500/u);
  project.scenes[0].caption = '';
  assert.match(makeSrt(project), /^1\r\n00:00:08,000/u);
});

test('the condensation demo has valid editable cards and a source', async () => {
  const project = readProject(JSON.parse(await readFile(new URL('../examples/ice-cup.json', import.meta.url), 'utf8')));
  const { clip, shown } = getFrame(project, 13.5);
  assert.equal(clip.cardB, '杯壁上的液态水');
  assert.equal(shown, true);
  assert.match(clip.source, /^https:\/\/www\.usgs\.gov\//);
  assert.match(makeSrt(project), /水蒸气/u);
});

test('draft export ignores unfinished scenes beyond its cutoff', () => {
  const project = createExample();
  project.scenes[0].caption = '';
  project.scenes[2].title = '';
  assert.deepEqual(getExportPlan(project, 10), { duration: 10, incomplete: -1 });
  assert.deepEqual(getExportPlan(project), { duration: 22, incomplete: 2 });
  project.scenes[1].duration = 6;
  project.scenes[1].title = '';
  assert.deepEqual(getExportPlan(project, 10), { duration: 10, incomplete: 1 });
});

test('clips can be duplicated, reordered, and removed without mutating the input', () => {
  const { scenes } = createExample();
  const duplicated = editScenes(scenes, 1, 'duplicate');
  assert.equal(duplicated.selected, 2);
  assert.deepEqual(duplicated.scenes[2], scenes[1]);
  assert.notEqual(duplicated.scenes[2], scenes[1]);
  const moved = editScenes(duplicated.scenes, 2, 'earlier');
  assert.equal(moved.selected, 1);
  assert.deepEqual(editScenes(moved.scenes, 1, 'remove').scenes, scenes);
  assert.equal(scenes.length, 4);
  assert.equal(editScenes([scenes[0]], 0, 'remove').scenes.length, 1);
  assert.equal(editScenes(Array(12).fill(scenes[0]), 0, 'add').scenes.length, 12);
});
