import { createApplication } from "@/lib/registration";
import { requireCustomer } from "@/lib/require-customer";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireCustomer();
  if (!session) {
    const login = new URL("/login", request.url);
    login.search = new URL(request.url).search;
    return Response.redirect(login, 303);
  }
  const id = await createApplication(session.customer.id);
  return Response.redirect(new URL(`/app/register/${id}/eligibility`, request.url), 303);
}
