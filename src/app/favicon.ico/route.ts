import { brandMarkSvg } from "@/config/brand";

export function GET() {
  return new Response(brandMarkSvg(), {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
