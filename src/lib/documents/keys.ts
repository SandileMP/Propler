const SAFE_NAME = /[^A-Za-z0-9._-]+/g;

export function documentObjectKey(customerId: string, documentId: string, filename: string): string {
  const safe = filename.replace(SAFE_NAME, "_").replace(/^\.+/, "").slice(0, 80) || "upload";
  return `customers/${customerId}/${documentId}/${safe}`;
}
