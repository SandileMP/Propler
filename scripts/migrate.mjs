import { DynamoDBClient, CreateTableCommand, DescribeTableCommand, UpdateContinuousBackupsCommand, UpdateTimeToLiveCommand } from "@aws-sdk/client-dynamodb";

const table = process.env.DYNAMODB_TABLE?.trim() ?? "";
if (!table) {
  console.log("migrate: DYNAMODB_TABLE is not set");
  process.exit(process.env.NODE_ENV === "production" ? 1 : 0);
}

const client = new DynamoDBClient({
  region: process.env.AWS_REGION?.trim() || "af-south-1",
  ...(process.env.DYNAMODB_ENDPOINT?.trim() ? { endpoint: process.env.DYNAMODB_ENDPOINT.trim() } : {}),
});

async function exists() {
  try {
    await client.send(new DescribeTableCommand({ TableName: table }));
    return true;
  } catch (error) {
    if (error && typeof error === "object" && "name" in error && error.name === "ResourceNotFoundException") return false;
    throw error;
  }
}

if (!(await exists())) {
  await client.send(new CreateTableCommand({
    TableName: table,
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "pk", AttributeType: "S" },
      { AttributeName: "sk", AttributeType: "S" },
      { AttributeName: "gsi1pk", AttributeType: "S" },
      { AttributeName: "gsi1sk", AttributeType: "S" },
      { AttributeName: "gsi2pk", AttributeType: "S" },
      { AttributeName: "gsi2sk", AttributeType: "S" },
      { AttributeName: "gsi3pk", AttributeType: "S" },
      { AttributeName: "gsi3sk", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "pk", KeyType: "HASH" },
      { AttributeName: "sk", KeyType: "RANGE" },
    ],
    GlobalSecondaryIndexes: ["gsi1", "gsi2", "gsi3"].map((name) => ({
      IndexName: name,
      KeySchema: [
        { AttributeName: `${name}pk`, KeyType: "HASH" },
        { AttributeName: `${name}sk`, KeyType: "RANGE" },
      ],
      Projection: { ProjectionType: "ALL" },
    })),
  }));
  console.log(`migrate: created ${table}`);
} else {
  console.log(`migrate: ${table} already exists`);
}

try {
  await client.send(new UpdateContinuousBackupsCommand({
    TableName: table,
    PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true },
  }));
  console.log("migrate: point-in-time recovery enabled");
} catch (error) {
  console.log(`migrate: PITR not changed (${error instanceof Error ? error.message : "unavailable"})`);
}

try {
  await client.send(new UpdateTimeToLiveCommand({
    TableName: table,
    TimeToLiveSpecification: { Enabled: true, AttributeName: "ttl" },
  }));
  console.log("migrate: TTL enabled on ttl");
} catch (error) {
  console.log(`migrate: TTL not changed (${error instanceof Error ? error.message : "unavailable"})`);
}
