/**
 * Helpers that apply decorators in code, for the controller classes `KnowledgeModule.forRoot` builds.
 */
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../config/knowledge.config";

/** Any class constructor: a controller class built at runtime. */
type AnyClass = abstract new (...args: any[]) => unknown;

/**
 * Applies method decorators to `target.prototype[key]` one at a time, in the given order, so a
 * wrapper decorator (`@CacheInvalidate`, `@Audit`, …) sees the metadata written before it and
 * copies it onto its wrapper.
 */
export function decorateMethod(target: AnyClass, key: string, decorators: MethodDecorator[]): void {
  for (const decorator of decorators) {
    const descriptor = Object.getOwnPropertyDescriptor(target.prototype, key)!;
    const result = decorator(target.prototype, key, descriptor);
    if (result) Object.defineProperty(target.prototype, key, result);
  }
}

/**
 * Gives every handler of `target` the app's route decorators for its route kind. `kinds` must name
 * exactly the public members of the controller: a handler missing from the map, or a key that is
 * not a handler, fails to compile.
 */
export function decorateRoutes<C>(
  target: abstract new (...args: any[]) => C,
  kinds: NoInfer<Record<keyof C, KnowledgeRouteKind>>,
  decorators: KnowledgeControllerDecorators | undefined,
): void {
  for (const [method, kind] of Object.entries<KnowledgeRouteKind>(kinds))
    decorateMethod(target, method, decorators?.routes?.[kind] ?? []);
}

/** Applies class decorators in the given order; a decorator that returns a class replaces the target. */
export function decorateClass<T extends AnyClass>(target: T, decorators: ClassDecorator[]): T {
  let current = target;
  for (const decorator of decorators) current = (decorator(current) as unknown as T | undefined) ?? current;
  return current;
}
