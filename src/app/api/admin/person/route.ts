import { cookies } from "next/headers";
import { z } from "zod";
import { answer, PERSON_COOKIE, readBody } from "@/lib/http";
import { PEOPLE } from "@/lib/people";

const schema = z.object({ id: z.string().refine((id) => PEOPLE.some((person) => person.id === id), "Unknown person") });

export const POST = (request: Request) =>
  answer(async () => {
    const { id } = await readBody(request, schema);
    (await cookies()).set(PERSON_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
    return { id };
  });
