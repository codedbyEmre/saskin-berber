// The tutorial of the first customer: node tools/test-tutor.mjs
import assert from 'assert'; import { lesson, LESSONS } from '../src/tutor.js';
let bad = 0; const test = (name, f) => { try { const r = f(); console.log('ok  ', name + (r ? ': ' + r : '')); } catch (e) { bad++; console.log('FAIL', name, '\n    ', e.message.split('\n')[0]); } };
const s = (o) => ({ at: 'shave', rite: null, step: 'foam', served: 0, shaved: 0, ...o });
test('one lesson for every step of the first shave, in order', () => { const got = [s({ at: 'ask' }), s({ at: 'answer' }), s({ rite: 'towel' }), s({}), s({ step: 'shave' }), s({ step: 'shave', shaved: 0.6 }), s({ rite: 'flame' }), s({ rite: 'cologne' }), s({ at: 'thanks' }), s({ at: 'change', served: 1 }), s({ at: 'ask', served: 1 })].map(lesson); assert.deepEqual(got, ['ask', null, 'towel', 'foam', 'shave', 'turn', 'flame', 'cologne', null, null, 'day']); });
test('every lesson has words, short enough to read at a glance', () => { for (const [k, v] of Object.entries(LESSONS)) assert(v.length > 10 && v.length <= 64, k + ' ' + v.length); });
process.exit(bad ? 1 : 0);
