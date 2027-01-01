import type { ActionName } from "./quotes";

export type Role = "owner" | "estimator" | "measurer";
export type Person = { id: string; name: string; role: Role; title: string };

export const TITLES: Record<Role, string> = { owner: "Owner", estimator: "Estimator", measurer: "Measurer" };

/** The people of the example shop. */
export const PEOPLE: Person[] = [
  { id: "nora", name: "Edith Tallis", role: "owner", title: TITLES.owner },
  { id: "owen", name: "Gus Holloway", role: "estimator", title: TITLES.estimator },
  { id: "dana", name: "Dana Reyes", role: "measurer", title: TITLES.measurer },
];

type Right = ActionName | "make-quote" | "see-prices" | "see-costs" | "edit-price-book";

const RIGHTS: Record<Role, Right[]> = {
  owner: ["make-quote", "see-prices", "see-costs", "edit-price-book", "measure", "mark-sent", "win", "lose", "move-visit", "refund"],
  estimator: ["make-quote", "see-prices", "measure", "mark-sent", "win", "lose", "move-visit"],
  measurer: ["measure"],
};

export const can = (person: Person, right: Right) => RIGHTS[person.role].includes(right);

/** "Edith Tallis" becomes "ET" */
export const initialsOf = (name: string) => name.split(" ").map((word) => word[0]).join("").slice(0, 2);
