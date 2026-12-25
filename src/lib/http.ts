import { cookies } from "next/headers";
import { z } from "zod";
import { PEOPLE, type Person } from "./people";
import { RuleError } from "./quotes";
import { PriceChanged } from "./shop";

export const PERSON_COOKIE = "person";

/** Who is working in the office. This project has no passwords: a new visitor is the owner until they switch. */
export async function currentPerson(): Promise<Person> {
  const id = (await cookies()).get(PERSON_COOKIE)?.value;
  return PEOPLE.find((person) => person.id === id) ?? PEOPLE[0];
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
