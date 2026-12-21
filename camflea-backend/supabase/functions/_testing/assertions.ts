export function assertEqual(actual: unknown, expected: unknown, message?: string): void {
  if (actual !== expected) {
    throw new Error(
      message ?? `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`,
    );
  }
}

export function assertDeepEqual(actual: unknown, expected: unknown, message?: string): void {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(message ?? `Expected ${expectedJson}, received ${actualJson}.`);
  }
}

export function assertTrue(value: unknown, message: string): void {
  if (!value) throw new Error(message);
}

export async function assertThrowsAsync(
  fn: () => Promise<unknown>,
  expectedSubstring?: string,
): Promise<Error> {
  try {
    await fn();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    if (expectedSubstring && !err.message.includes(expectedSubstring)) {
      throw new Error(
        `Expected error message to include ${JSON.stringify(expectedSubstring)}, received ${
          JSON.stringify(err.message)
        }.`,
      );
    }
    return err;
  }
  throw new Error("Expected promise to reject, but it resolved.");
}

export function assertThrows(fn: () => unknown, expectedSubstring?: string): Error {
  try {
    fn();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    if (expectedSubstring && !err.message.includes(expectedSubstring)) {
      throw new Error(
        `Expected error message to include ${JSON.stringify(expectedSubstring)}, received ${
          JSON.stringify(err.message)
        }.`,
      );
    }
    return err;
  }
  throw new Error("Expected function to throw, but it returned.");
}
