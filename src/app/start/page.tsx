import { redirect } from "next/navigation";
import { checkoutEnabled } from "@/config/launch";

export default function StartRedirect() {
  redirect(checkoutEnabled() ? "/app/register/new" : "/waitlist");
}
