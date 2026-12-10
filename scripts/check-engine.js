function digitsWithoutZeros(value) {
  return String(value)
    .replace(/0/g, "")
    .split("")
    .map(Number)
    .filter((d) => d >= 1 && d <= 9);
}

const seq = [];
for (let n = 1; n <= 100; n += 1) {
  seq.push(...digitsWithoutZeros(n));
}
const first = seq.slice(0, 16).join("");
if (first !== "1234567891111213") {
  throw new Error(first);
}
const date = new Date(2027, 8, 3);
const stamped = digitsWithoutZeros(
  `${date.getDate()}${date.getMonth() + 1}${date.getFullYear()}`,
).join("");
if (stamped !== "39227") {
  throw new Error(stamped);
}
console.log("engine ok", first, stamped);
