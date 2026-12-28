import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";

export type IndexName = "gsi1" | "gsi2" | "gsi3";

export type Item = {
  pk: string;
  sk: string;
  entity: string;
  gsi1pk?: string;
  gsi1sk?: string;
  gsi2pk?: string;
  gsi2sk?: string;
  gsi3pk?: string;
  gsi3sk?: string;
  ttl?: number;
  [key: string]: unknown;
};

type MemoryState = { items: Map<string, Item> };

const globalStore = globalThis as unknown as { proplerMemory?: MemoryState; proplerDoc?: DynamoDBDocumentClient };

function memory(): MemoryState {
  globalStore.proplerMemory ??= { items: new Map() };
  return globalStore.proplerMemory;
}

function keyOf(pk: string, sk: string): string {
  return `${pk}\u0000${sk}`;
}

function building(): boolean {
  return process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
}

export function usingDynamo(): boolean {
  return (process.env.DYNAMODB_TABLE?.trim() ?? "") !== "" && process.env.DYNAMODB_MEMORY !== "1";
}

function tableName(): string {
  const name = process.env.DYNAMODB_TABLE?.trim() ?? "";
  if (!name) throw new Error("DYNAMODB_TABLE is not set");
  return name;
}

function doc(): DynamoDBDocumentClient {
  if (!globalStore.proplerDoc) {
    const endpoint = process.env.DYNAMODB_ENDPOINT?.trim();
    const client = new DynamoDBClient({
      region: process.env.AWS_REGION?.trim() || "af-south-1",
      ...(endpoint ? { endpoint } : {}),
    });
    globalStore.proplerDoc = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  return globalStore.proplerDoc;
}

function assertStore(): void {
  if (usingDynamo() || building()) return;
  if (process.env.NODE_ENV === "production") throw new Error("DYNAMODB_TABLE is not set");
}

export function resetMemoryStore(): void {
  globalStore.proplerMemory = { items: new Map() };
}

export async function getItem<T extends Item = Item>(pk: string, sk: string): Promise<T | null> {
  assertStore();
  if (!usingDynamo()) return (memory().items.get(keyOf(pk, sk)) as T | undefined) ?? null;
  const result = await doc().send(new GetCommand({ TableName: tableName(), Key: { pk, sk } }));
  return (result.Item as T | undefined) ?? null;
}

export async function putItem(item: Item, options?: { ifNotExists?: boolean; expect?: Record<string, unknown>; attributeNotExists?: string[] }): Promise<boolean> {
  assertStore();
  if (!usingDynamo()) {
    const current = memory().items.get(keyOf(item.pk, item.sk));
    if (options?.ifNotExists && current) return false;
    if (options?.expect) {
      if (!current) return false;
      for (const [field, value] of Object.entries(options.expect)) {
        if (current[field] !== value) return false;
      }
    }
    if (options?.attributeNotExists) {
      if (!current) return false;
      for (const field of options.attributeNotExists) {
        if (current[field] != null) return false;
      }
    }
    memory().items.set(keyOf(item.pk, item.sk), { ...item });
    return true;
  }
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = {};
  const parts: string[] = [];
  if (options?.ifNotExists) parts.push("attribute_not_exists(pk)");
  if (options?.expect) {
    for (const [field, value] of Object.entries(options.expect)) {
      names[`#${field}`] = field;
      values[`:${field}`] = value;
      parts.push(`#${field} = :${field}`);
    }
  }
  if (options?.attributeNotExists) {
    for (const field of options.attributeNotExists) {
      names[`#${field}`] = field;
      parts.push(`attribute_not_exists(#${field})`);
    }
  }
  try {
    await doc().send(new PutCommand({
      TableName: tableName(),
      Item: item,
      ...(parts.length ? { ConditionExpression: parts.join(" AND "), ExpressionAttributeNames: Object.keys(names).length ? names : undefined, ExpressionAttributeValues: Object.keys(values).length ? values : undefined } : {}),
    }));
    return true;
  } catch (error) {
    if ((error as { name?: string }).name === "ConditionalCheckFailedException") return false;
    throw error;
  }
}

export async function deleteItem(pk: string, sk: string): Promise<void> {
  assertStore();
  if (!usingDynamo()) {
    memory().items.delete(keyOf(pk, sk));
    return;
  }
  await doc().send(new DeleteCommand({ TableName: tableName(), Key: { pk, sk } }));
}

export async function queryItems<T extends Item = Item>(input: {
  pk: string;
  skPrefix?: string;
  index?: IndexName;
  limit?: number;
  reverse?: boolean;
}): Promise<T[]> {
  assertStore();
  const pkField = input.index ? `${input.index}pk` : "pk";
  const skField = input.index ? `${input.index}sk` : "sk";
  if (!usingDynamo()) {
    const rows = [...memory().items.values()].filter((item) => {
      if (item[pkField] !== input.pk) return false;
      if (!input.skPrefix) return true;
      return String(item[skField] ?? "").startsWith(input.skPrefix);
    });
    rows.sort((a, b) => String(a[skField] ?? "").localeCompare(String(b[skField] ?? "")));
    if (input.reverse) rows.reverse();
    return (input.limit ? rows.slice(0, input.limit) : rows) as T[];
  }
  const names: Record<string, string> = { "#pk": pkField };
  const values: Record<string, unknown> = { ":pk": input.pk };
  let key = "#pk = :pk";
  if (input.skPrefix) {
    names["#sk"] = skField;
    values[":sk"] = input.skPrefix;
    key += " AND begins_with(#sk, :sk)";
  }
  const items: T[] = [];
  let startKey: Record<string, unknown> | undefined;
  do {
    const remaining = input.limit ? input.limit - items.length : undefined;
    const result = await doc().send(new QueryCommand({
      TableName: tableName(),
      IndexName: input.index,
      KeyConditionExpression: key,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ScanIndexForward: !input.reverse,
      Limit: remaining,
      ExclusiveStartKey: startKey,
    }));
    items.push(...((result.Items ?? []) as T[]));
    startKey = result.LastEvaluatedKey as Record<string, unknown> | undefined;
  } while (startKey && (!input.limit || items.length < input.limit));
  return input.limit ? items.slice(0, input.limit) : items;
}

export async function pingStore(): Promise<void> {
  assertStore();
  if (!usingDynamo()) return;
  await queryItems({ pk: "HEALTH", limit: 1 });
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function ttlAfter(seconds: number): number {
  return Math.floor(Date.now() / 1000) + seconds;
}
