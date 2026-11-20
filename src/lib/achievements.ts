import type { CollectionEntry } from "astro:content";
import type { ImageMetadata } from "astro";

export type AchievementEntry = CollectionEntry<"achievements">;

/** See the note in lib/events.ts — these keys are real paths, not slugs. */
const achievementImages = import.meta.glob<ImageMetadata>(
  "/src/content/achievements/**/*.{png,jpg,jpeg,webp,gif,svg}",
  { eager: true, import: "default" }
);

/** "src/content/achievements/Sumo Tournament Nov 2026/index.md" -> "Sumo Tournament Nov 2026" */
export const folderOf = (entry: AchievementEntry) =>
  (entry.filePath ?? "")
    .replace(/^src\/content\/achievements\//, "")
    .split("/")
    .slice(0, -1)
    .join("/");

/**
 * The first image beside the entry's index.md, sorted naturally so "2.png"
 * comes before "10.png". Undefined when the folder has no image: callers then
 * show the gradient panel rather than an empty <img>.
 */
export const imageOf = (entry: AchievementEntry): ImageMetadata | undefined => {
  const prefix = `/src/content/achievements/${folderOf(entry)}/`;
  const key = Object.keys(achievementImages)
    .filter((path) => path.startsWith(prefix) && !path.slice(prefix.length).includes("/"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))[0];

  return key ? achievementImages[key] : undefined;
};

export const byDateDesc = (a: AchievementEntry, b: AchievementEntry) =>
  new Date(b.data.date).getTime() - new Date(a.data.date).getTime();

/** "Achievement" or "Notice", for the label on each slide and entry. */
export const kindLabel = (entry: AchievementEntry) =>
  entry.data.kind === "notice" ? "Notice" : "Achievement";

/** Where each entry lives on the achievements page. */
export const hrefOf = (entry: AchievementEntry) => `/achievements#${entry.id}`;

/** "Nov 2026" — achievements are about when, not what time. */
export const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });

/** The entries shown on the home page carousel: featured, newest first. */
export const featuredAchievements = (entries: AchievementEntry[], max = 6) =>
  entries.filter((entry) => entry.data.featured).sort(byDateDesc).slice(0, max);
