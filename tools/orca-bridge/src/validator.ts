/**
 * 의존성 없는 소형 JSON Schema 검증기(1차 검증용). 지원: type, enum, const, required, properties,
 * additionalProperties, items, min/max(Length|Items|imum), exclusive*, pattern, uniqueItems,
 * allOf/anyOf/oneOf/not, $ref(#/… 로컬 참조). 미지원 키워드는 무시한다 — 최종 게이트는 서버(T05).
 */
export type JsonSchema = boolean | { [keyword: string]: unknown };

export interface ValidationError {
  path: string;
  message: string;
}

const MAX_ERRORS = 50;
const MAX_DEPTH = 64;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function jsonTypeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
  return typeof value;
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }
  if (Array.isArray(b)) return false;
  if (typeof a === "object" && typeof b === "object") {
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = Object.keys(left);
    if (keys.length !== Object.keys(right).length) return false;
    return keys.every((key) => deepEqual(left[key], right[key]));
  }
  return false;
}

export function resolveRef(ref: string, root: JsonSchema): JsonSchema | undefined {
  if (!ref.startsWith("#")) return undefined;
  const pointer = ref.slice(1);
  if (pointer === "" || pointer === "/") return root;
  const parts = pointer
    .replace(/^\//, "")
    .split("/")
    .map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current: unknown = root;
  for (const part of parts) {
    if (!isPlainObject(current) || !(part in current)) return undefined;
    current = current[part];
  }
  if (typeof current === "boolean" || isPlainObject(current)) return current as JsonSchema;
  return undefined;
}

export function validateAgainstSchema(schema: JsonSchema, value: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  validateNode(schema, value, "$", schema, errors, 0);
  return errors;
}

function push(errors: ValidationError[], path: string, message: string): void {
  if (errors.length < MAX_ERRORS) errors.push({ path, message });
}

function validateNode(
  schema: JsonSchema,
  value: unknown,
  path: string,
  root: JsonSchema,
  errors: ValidationError[],
  depth: number,
): void {
  if (errors.length >= MAX_ERRORS) return;
  if (depth > MAX_DEPTH) {
    push(errors, path, "스키마 깊이 초과");
    return;
  }
  if (typeof schema === "boolean") {
    if (!schema) push(errors, path, "허용되지 않는 값(schema: false)");
    return;
  }
  if (typeof schema.$ref === "string") {
    const target = resolveRef(schema.$ref, root);
    if (target === undefined) {
      push(errors, path, `해석할 수 없는 $ref: ${schema.$ref}`);
      return;
    }
    validateNode(target, value, path, root, errors, depth + 1);
    return;
  }

  if ("const" in schema && !deepEqual(value, schema.const)) {
    push(errors, path, `값이 ${JSON.stringify(schema.const)} 이어야 합니다`);
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((candidate) => deepEqual(candidate, value))) {
    push(
      errors,
      path,
      `허용 값(${schema.enum.map((candidate) => JSON.stringify(candidate)).join(", ")}) 중 하나여야 합니다`,
    );
  }

  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = jsonTypeOf(value);
    const matches = types.some(
      (type) => type === actual || (type === "number" && actual === "integer"),
    );
    if (!matches) {
      push(errors, path, `타입이 ${types.join("|")} 이어야 하는데 ${actual} 입니다`);
      return;
    }
  }

  if (typeof value === "string") {
    const length = [...value].length;
    if (typeof schema.minLength === "number" && length < schema.minLength) {
      push(errors, path, `길이가 최소 ${schema.minLength} 이어야 합니다`);
    }
    if (typeof schema.maxLength === "number" && length > schema.maxLength) {
      push(errors, path, `길이가 최대 ${schema.maxLength} 이어야 합니다`);
    }
    if (typeof schema.pattern === "string") {
      let matched = true;
      try {
        matched = new RegExp(schema.pattern, "u").test(value);
      } catch {
        matched = true;
      }
      if (!matched) push(errors, path, `패턴 ${schema.pattern} 과 맞지 않습니다`);
    }
  }

  if (typeof value === "number") {
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      push(errors, path, `최소 ${schema.minimum} 이어야 합니다`);
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      push(errors, path, `최대 ${schema.maximum} 이어야 합니다`);
    }
    if (typeof schema.exclusiveMinimum === "number" && value <= schema.exclusiveMinimum) {
      push(errors, path, `${schema.exclusiveMinimum} 보다 커야 합니다`);
    }
    if (typeof schema.exclusiveMaximum === "number" && value >= schema.exclusiveMaximum) {
      push(errors, path, `${schema.exclusiveMaximum} 보다 작아야 합니다`);
    }
  }

  if (Array.isArray(value)) {
    if (typeof schema.minItems === "number" && value.length < schema.minItems) {
      push(errors, path, `항목이 최소 ${schema.minItems}개여야 합니다`);
    }
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems) {
      push(errors, path, `항목이 최대 ${schema.maxItems}개여야 합니다`);
    }
    if (schema.uniqueItems === true) {
      for (let i = 0; i < value.length; i += 1) {
        for (let j = i + 1; j < value.length; j += 1) {
          if (deepEqual(value[i], value[j])) {
            push(errors, `${path}[${j}]`, "중복 항목");
            break;
          }
        }
      }
    }
    const items = schema.items;
    if (items !== undefined && (typeof items === "boolean" || isPlainObject(items))) {
      value.forEach((item, index) => {
        validateNode(items as JsonSchema, item, `${path}[${index}]`, root, errors, depth + 1);
      });
    }
  }

  if (isPlainObject(value)) {
    if (Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (typeof key === "string" && !(key in value)) {
          push(errors, `${path}.${key}`, "필수 항목이 없습니다");
        }
      }
    }
    const properties = isPlainObject(schema.properties) ? schema.properties : {};
    for (const [key, propertySchema] of Object.entries(properties)) {
      if (key in value) {
        validateNode(
          propertySchema as JsonSchema,
          value[key],
          `${path}.${key}`,
          root,
          errors,
          depth + 1,
        );
      }
    }
    const additional = schema.additionalProperties;
    if (additional !== undefined) {
      for (const key of Object.keys(value)) {
        if (key in properties) continue;
        if (additional === false) {
          push(errors, `${path}.${key}`, "허용되지 않는 추가 항목");
        } else if (isPlainObject(additional)) {
          validateNode(
            additional as JsonSchema,
            value[key],
            `${path}.${key}`,
            root,
            errors,
            depth + 1,
          );
        }
      }
    }
  }

  if (Array.isArray(schema.allOf)) {
    for (const sub of schema.allOf) {
      validateNode(sub as JsonSchema, value, path, root, errors, depth + 1);
    }
  }
  if (Array.isArray(schema.anyOf)) {
    const passes = schema.anyOf.some(
      (sub) => countErrors(sub as JsonSchema, value, root, depth + 1) === 0,
    );
    if (!passes) push(errors, path, "anyOf 중 어느 것과도 맞지 않습니다");
  }
  if (Array.isArray(schema.oneOf)) {
    const matched = schema.oneOf.filter(
      (sub) => countErrors(sub as JsonSchema, value, root, depth + 1) === 0,
    ).length;
    if (matched !== 1) {
      push(errors, path, `oneOf 중 정확히 하나와 맞아야 하는데 ${matched}개와 맞습니다`);
    }
  }
  if (schema.not !== undefined && (typeof schema.not === "boolean" || isPlainObject(schema.not))) {
    if (countErrors(schema.not as JsonSchema, value, root, depth + 1) === 0) {
      push(errors, path, "not 조건을 위반합니다");
    }
  }
}

function countErrors(schema: JsonSchema, value: unknown, root: JsonSchema, depth: number): number {
  const scratch: ValidationError[] = [];
  validateNode(schema, value, "$", root, scratch, depth);
  return scratch.length;
}

export function formatValidationErrors(errors: ValidationError[], limit = 5): string {
  return errors
    .slice(0, limit)
    .map((error) => `${error.path}: ${error.message}`)
    .join("; ");
}
