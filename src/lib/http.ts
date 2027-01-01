import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { companyDatabase } from "@/company/database";
import { signedInStaff } from "@/company/session";
import { PEOPLE, TITLES, type Person, type Role } from "./people";
import { RuleError } from "./quotes";
import { PriceChanged } from "./shop";

/*
 * A shop with its own database signs in with an email and a password. The public demo has no accounts: there a cookie
 * names one of three example people, and a new visitor is the owner until they switch.
 */
const DEMO_COOKIE = "person";

export const isDemo = () => companyDatabase() === null;

/** Null when nobody is signed in. */
async function signedInPerson(): Promise<Person | null> {
  if (!isDemo()) {
    const staff = await signedInStaff();
    if (!staff) return null;
    const role = staff.role as Role;
    return { id: String(staff.id), name: String(staff.name), role, title: TITLES[role] };
  }
  const id = (await cookies()).get(DEMO_COOKIE)?.value;
  return PEOPLE.find((person) => person.id === id) ?? PEOPLE[0];
}

/** For pages. Every page calls it: a layout alone does not protect the pages under it. */
export async function currentPerson(): Promise<Person> {
  return (await signedInPerson()) ?? redirect("/sign-in");
}

/** For API routes. */
export async function requirePerson(): Promise<Person> {
  const person = await signedInPerson();
  if (!person) throw new RuleError("Sign in first.", 401);
  return person;
}

/** Only in the demo. */
export async function switchPerson(id: string) {
  if (isDemo()) (await cookies()).set(DEMO_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
}

/** Reads and checks a JSON body. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const body: unknown = await request.json().catch(() => null);
  return schema.parse(body);
}

/** Turns the errors we expect into short answers. Anything else is logged and hidden from the visitor. */
export async function answer(work: () => Promise<object>): Promise<Response> {
  try {
    return Response.json(await work());
  } catch (error) {
    if (error instanceof PriceChanged) return Response.json({ error: error.message, range: error.range }, { status: error.status });
    if (error instanceof RuleError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof z.ZodError) {
      const [issue] = error.issues;
      return Response.json({ error: issue.message, field: issue.path.join(".") }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
  }
}
