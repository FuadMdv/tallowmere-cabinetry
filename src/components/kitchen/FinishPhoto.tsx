import type { Finish, Kitchen } from "@/lib/kitchen";

/** One finished kitchen for each finish. Free photos from Unsplash. */
const PHOTOS: Record<Finish, string> = {
  chalk: "1582913130063-8318329a94a3",
  fog: "1665507279638-5b48073c637b",
  sage: "1722942430337-c195f49747fa",
  pine: "1787755336845-45d78fe7d580",
  harbor: "1602028915047-37269d1a73f7",
  soot: "1631048498692-af6262577031",
  oak: "1631048835473-73c7aaf86096",
  walnut: "1512916194211-3f2b7f5f7de3",
};

/** Framed doors in oak look nothing like flat ones, so they have their own photo. */
const FRAMED_OAK = "1611005893660-34445879f48a";

type PhotoProps = { look: Pick<Kitchen, "door" | "finish">; width: number; height: number; alt?: string };

/** `width` and `height` are the size on the screen; the file is twice as large for sharp displays. */
export function FinishPhoto({ look: { door, finish }, width, height, alt = "" }: PhotoProps) {
  const photo = finish === "oak" && door !== "slab" ? FRAMED_OAK : PHOTOS[finish];
  const src = `https://images.unsplash.com/photo-${photo}?w=${width * 2}&h=${height * 2}&fit=crop&q=75&auto=format`;
  // eslint-disable-next-line @next/next/no-img-element -- the photos come from Unsplash's own image service
  return <img src={src} alt={alt} width={width} height={height} />;
}
