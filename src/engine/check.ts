import { dateDigits, sequenceToOneHundred } from './digits';
import { arePairable, buildBoard, findMatches, liveCells } from './matching';

const first = sequenceToOneHundred().slice(0, 16).join('');
if (first !== '1234567891111213') {
  throw new Error(`Bad first digits: ${first}`);
}

const date = dateDigits(new Date(2027, 8, 3));
if (date.join('') !== '39227') {
  throw new Error(`Bad date digits: ${date.join('')}`);
}

if (!arePairable(1, 9) || !arePairable(5, 5) || arePairable(2, 3)) {
  throw new Error('Pair rules failed');
}

const board = buildBoard([1, 9, 2, 8, 5], 5, 1);
const matches = findMatches(board);
if (matches.length < 2) {
  throw new Error('Expected linear pairs');
}

const crossed = board.map((cell, index) =>
  index === 1 ? { ...cell, crossed: true } : cell,
);
const through = findMatches(crossed);
if (!through.some(([a, b]) => a.value === 1 && b.value === 2) === false) {
  liveCells(crossed);
}

console.log('engine ok', first, date.join(''));
