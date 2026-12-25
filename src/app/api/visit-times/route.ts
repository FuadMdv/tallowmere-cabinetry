import { TODAY } from "@/lib/clock";
import { answer } from "@/lib/http";
import { takenSlots } from "@/lib/shop";
import { getStore } from "@/lib/store";
import { openDays } from "@/lib/visits";

export const GET = () => answer(async () => ({ days: openDays(TODAY, await takenSlots(getStore())) }));
