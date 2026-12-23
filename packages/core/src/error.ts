abstract class AppComposeError extends Error {
  static readonly TAG = "[app-compose]"

  constructor(message: string) {
    super(`${AppComposeError.TAG} ${message}`)
    this.name = new.target.name
  }
}

class RecursiveReadError extends AppComposeError {
  constructor() {
    super("Cannot call scope.get() while resolving a Spot.")
  }
}

class DependencyCycleError extends AppComposeError {
  constructor(readonly ref: symbol) {
    super(`${describe(ref)} depends on itself.`)
  }
}

class ContextCycleError extends AppComposeError {
  constructor(
    readonly ref: symbol,
    readonly path: string,
  ) {
    super(`${describe(ref)} depends on itself at ${path}.`)
  }
}

class DuplicateRunnableError extends AppComposeError {
  constructor(readonly path: string) {
    super(`Duplicate Runnable at ${path}.`)
  }
}

class AmbiguousSourceError extends AppComposeError {
  constructor(readonly ref: symbol) {
    super(`Multiple sources for ${describe(ref)}.`)
  }
}

class InvalidShapeError extends AppComposeError {
  constructor(readonly value: unknown) {
    super(`Invalid context: expected a Spot, array, or record, got ${String(value)}.`)
  }
}

class InvalidContextError extends AppComposeError {
  constructor(
    readonly value: unknown,
    readonly path: string,
  ) {
    super(`Invalid context at ${path}: expected a Spot, array, or record, got ${String(value)}.`)
  }
}

class UnsatisfiedDependencyError extends AppComposeError {
  constructor(
    readonly missing: readonly symbol[],
    readonly path: string,
  ) {
    const list = missing.map(describe).join(", ")
    super(`Dependencies unavailable at ${path}: ${list}.`)
  }
}

class UnusedLinkError extends AppComposeError {
  constructor(readonly ref: symbol) {
    super(`Unused link to ${describe(ref)}.`)
  }
}

class ReadonlySpotError extends AppComposeError {
  constructor() {
    super("Cannot modify a Spot.")
  }
}

class InvalidWireError extends AppComposeError {
  constructor(
    readonly path: string,
    reason: string,
  ) {
    super(`Invalid Wire at "${path}": ${reason}.`)
  }
}

class InvalidComposableError extends AppComposeError {
  constructor(readonly method: "step" | "branch") {
    super(`Invalid argument passed to ${method}.`)
  }
}

const describe = (ref: symbol) => ref.description ?? "Unnamed Spot"

export {
  AppComposeError,
  RecursiveReadError,
  DependencyCycleError,
  ContextCycleError,
  DuplicateRunnableError,
  AmbiguousSourceError,
  InvalidShapeError,
  InvalidContextError,
  UnsatisfiedDependencyError,
  UnusedLinkError,
  ReadonlySpotError,
  InvalidWireError,
  InvalidComposableError,
}
