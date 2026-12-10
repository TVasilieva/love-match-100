/** Run async tasks one after another; later callers wait for earlier ones. */
export function createSerialQueue() {
  let tail: Promise<void> = Promise.resolve();

  return (task: () => Promise<void>) => {
    const run = tail.then(task, task);
    tail = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
}
