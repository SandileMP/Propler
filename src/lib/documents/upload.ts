import { site } from "@/config/site";

export function uploadAllowed(file: { size: number; type: string }): boolean {
  return (
    file.size > 0 &&
    file.size <= site.maxUploadBytes &&
    site.allowedUploadTypes.includes(file.type as (typeof site.allowedUploadTypes)[number])
  );
}
