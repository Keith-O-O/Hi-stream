import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { genresTable, contentTable, contentGenresTable } from "@workspace/db/schema";
import { usersTable, profilesTable } from "@workspace/db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const db = drizzle(client);

console.log("🌱 Seeding database...");

// Genres
const genreNames = [
  { name: "Action", slug: "action" },
  { name: "Drama", slug: "drama" },
  { name: "Sci-Fi", slug: "sci-fi" },
  { name: "Comedy", slug: "comedy" },
  { name: "Thriller", slug: "thriller" },
  { name: "Horror", slug: "horror" },
  { name: "Romance", slug: "romance" },
  { name: "Documentary", slug: "documentary" },
  { name: "Animation", slug: "animation" },
  { name: "Crime", slug: "crime" },
];

const existingGenres = await db.select().from(genresTable);
let genres = existingGenres;
if (existingGenres.length === 0) {
  genres = await db.insert(genresTable).values(genreNames).returning();
  console.log(`✓ Inserted ${genres.length} genres`);
} else {
  console.log(`✓ Genres already exist (${existingGenres.length})`);
}

const genreMap: Record<string, number> = {};
genres.forEach((g) => { genreMap[g.name] = g.id; });

// Content
const existingContent = await db.select().from(contentTable);
if (existingContent.length > 0) {
  console.log(`✓ Content already exists (${existingContent.length} items). Skipping.`);
  await client.end();
  process.exit(0);
}

const movies = [
  {
    title: "Galactic Horizon",
    description: "A crew of astronauts ventures beyond the known galaxy and discovers an ancient alien civilization that threatens humanity's existence.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "PG-13",
    duration: 142,
    cast: ["James Carter", "Priya Nair", "Tom Weston"],
    director: "Sarah Chen",
    requiredTier: "free",
    popularity: 95,
    isFeatured: true,
    genres: ["Sci-Fi", "Action"],
  },
  {
    title: "The Last Borough",
    description: "In a crumbling city, a detective uncovers a web of corruption that reaches the highest levels of government.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "R",
    duration: 118,
    cast: ["Marcus Dean", "Elena Voss", "Ray Huang"],
    director: "David Okafor",
    requiredTier: "free",
    popularity: 88,
    isFeatured: false,
    genres: ["Crime", "Thriller"],
  },
  {
    title: "Sunlit Shores",
    description: "Two strangers meet at a beachside resort and discover they share more than just a holiday destination.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1280&h=720&fit=crop",
    releaseYear: 2022,
    rating: "PG",
    duration: 105,
    cast: ["Sophie Lane", "Carlos Mendez"],
    director: "Amara Singh",
    requiredTier: "free",
    popularity: 72,
    isFeatured: false,
    genres: ["Romance", "Drama"],
  },
  {
    title: "Iron Protocol",
    description: "A super-soldier defects from a black-ops program and must expose the truth before being silenced permanently.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "R",
    duration: 128,
    cast: ["Viktor Kral", "Natasha Brooks", "Daniel Yun"],
    director: "Marcus Hill",
    requiredTier: "basic",
    popularity: 91,
    isFeatured: false,
    genres: ["Action", "Thriller"],
  },
  {
    title: "The Quiet Algorithm",
    description: "A tech whistleblower flees a surveillance state armed only with a stolen AI that may reshape the future of privacy.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1280&h=720&fit=crop",
    releaseYear: 2024,
    rating: "PG-13",
    duration: 134,
    cast: ["Lena Park", "Finn Walsh", "Zhou Lei"],
    director: "Ines Carvalho",
    requiredTier: "basic",
    popularity: 84,
    isFeatured: false,
    genres: ["Sci-Fi", "Thriller"],
  },
  {
    title: "Hollow Earth",
    description: "Scientists drilling to the planet's core discover a vast subterranean world inhabited by terrifying creatures.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1516912481808-3406841bd33c?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1516912481808-3406841bd33c?w=1280&h=720&fit=crop",
    releaseYear: 2022,
    rating: "R",
    duration: 112,
    cast: ["Owen Gray", "Mia Santos", "Peter Volkov"],
    director: "Kenji Mura",
    requiredTier: "free",
    popularity: 79,
    isFeatured: false,
    genres: ["Horror", "Sci-Fi"],
  },
  {
    title: "Laughing Stock",
    description: "A failed stand-up comedian accidentally becomes a viral sensation and must navigate overnight fame.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "PG-13",
    duration: 98,
    cast: ["Charlie Fox", "Priya Thomas", "Ben Osei"],
    director: "Lucy Kim",
    requiredTier: "free",
    popularity: 76,
    isFeatured: false,
    genres: ["Comedy", "Drama"],
  },
  {
    title: "Crimson Tide Rising",
    description: "A marine biologist races to stop a corporation from releasing a toxin that would devastate ocean ecosystems worldwide.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?w=1280&h=720&fit=crop",
    releaseYear: 2024,
    rating: "PG-13",
    duration: 122,
    cast: ["Isla Ford", "Raj Mehta"],
    director: "Fatoumata Diallo",
    requiredTier: "premium",
    popularity: 82,
    isFeatured: false,
    genres: ["Action", "Drama"],
  },
  {
    title: "Neon Requiem",
    description: "In a neon-drenched dystopia, a disgraced musician uncovers a conspiracy that uses music to control minds.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "R",
    duration: 116,
    cast: ["Jazz Monroe", "Hana Yuki", "Andre Blanc"],
    director: "Soren Petersen",
    requiredTier: "basic",
    popularity: 86,
    isFeatured: false,
    genres: ["Sci-Fi", "Crime"],
  },
  {
    title: "Paper Tigers",
    description: "Four small-town kids stumble upon a decades-old murder mystery that rocks their sleepy community to its core.",
    type: "movie",
    thumbnailUrl: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=1280&h=720&fit=crop",
    releaseYear: 2022,
    rating: "PG-13",
    duration: 108,
    cast: ["Ella Bright", "Noah Keane", "Zara Obi", "Luke Moss"],
    director: "Claire Dubois",
    requiredTier: "free",
    popularity: 74,
    isFeatured: false,
    genres: ["Drama", "Thriller"],
  },
];

const series = [
  {
    title: "The Meridian",
    description: "Political intrigue, ancient prophecies, and warring factions collide in this epic fantasy spanning continents and centuries.",
    type: "series",
    thumbnailUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1280&h=720&fit=crop",
    releaseYear: 2022,
    rating: "TV-MA",
    seasonCount: 3,
    episodeCount: 30,
    cast: ["Aria Stone", "Deke Osman", "Yumi Tanaka", "Rafi Solis"],
    director: "Elena Marchetti",
    requiredTier: "free",
    popularity: 97,
    isFeatured: false,
    genres: ["Drama", "Action"],
  },
  {
    title: "Parallel Lines",
    description: "When a physicist accidentally splits reality, her alternate selves must collaborate across dimensions to save both worlds.",
    type: "series",
    thumbnailUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "TV-14",
    seasonCount: 2,
    episodeCount: 18,
    cast: ["Noa Becker", "Hugo Flame", "Sasha Voronov"],
    director: "Jin-ho Park",
    requiredTier: "basic",
    popularity: 93,
    isFeatured: false,
    genres: ["Sci-Fi", "Drama"],
  },
  {
    title: "Wildfire County",
    description: "A fire investigator in rural Australia unravels a pattern of suspicious blazes pointing to a dangerous organized network.",
    type: "series",
    thumbnailUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "TV-14",
    seasonCount: 1,
    episodeCount: 8,
    cast: ["Sam Rourke", "Clem Bauer"],
    director: "Phoebe McAllister",
    requiredTier: "free",
    popularity: 85,
    isFeatured: false,
    genres: ["Crime", "Thriller"],
  },
  {
    title: "Casa Loco",
    description: "A multigenerational family navigates love, rivalry, and hilarious misunderstandings in their chaotic Buenos Aires home.",
    type: "series",
    thumbnailUrl: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1280&h=720&fit=crop",
    releaseYear: 2022,
    rating: "TV-PG",
    seasonCount: 4,
    episodeCount: 40,
    cast: ["Rosa Vargas", "Mateo Reyes", "Elena Cruz", "Paco Gil"],
    director: "Valentina Rios",
    requiredTier: "free",
    popularity: 78,
    isFeatured: false,
    genres: ["Comedy", "Drama"],
  },
  {
    title: "Night Protocol",
    description: "An elite covert unit operates in the shadows to neutralize threats that official agencies cannot acknowledge.",
    type: "series",
    thumbnailUrl: "https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?w=1280&h=720&fit=crop",
    releaseYear: 2024,
    rating: "TV-MA",
    seasonCount: 2,
    episodeCount: 16,
    cast: ["Rex Stone", "Lila Crane", "Dmitri Volkov"],
    director: "Anton Reeves",
    requiredTier: "premium",
    popularity: 90,
    isFeatured: false,
    genres: ["Action", "Thriller"],
  },
  {
    title: "Bloom",
    description: "An aspiring florist in Tokyo discovers her flowers have a mysterious power to reveal people's deepest emotions.",
    type: "series",
    thumbnailUrl: "https://images.unsplash.com/photo-1490750967868-88df5691cc81?w=400&h=600&fit=crop",
    backdropUrl: "https://images.unsplash.com/photo-1490750967868-88df5691cc81?w=1280&h=720&fit=crop",
    releaseYear: 2023,
    rating: "TV-14",
    seasonCount: 1,
    episodeCount: 10,
    cast: ["Hana Mori", "Kenji Ito", "Yuna Park"],
    director: "Mirei Sato",
    requiredTier: "basic",
    popularity: 81,
    isFeatured: false,
    genres: ["Romance", "Drama"],
  },
];

const allContent = [...movies, ...series];

for (const item of allContent) {
  const { genres: itemGenres, ...rest } = item;
  const [inserted] = await db.insert(contentTable).values({
    ...rest,
    cast: rest.cast,
  }).returning();

  const genreLinks = itemGenres
    .filter((g) => genreMap[g] !== undefined)
    .map((g) => ({ contentId: inserted.id, genreId: genreMap[g] }));

  if (genreLinks.length > 0) {
    await db.insert(contentGenresTable).values(genreLinks);
  }
}

console.log(`✓ Inserted ${allContent.length} content items`);

// Demo user
const existingUser = await db.select().from(usersTable).limit(1);
if (existingUser.length === 0) {
  // Use a pre-hashed bcrypt password for "password123"
  const [user] = await db.insert(usersTable).values({
    email: "demo@histream.tv",
    passwordHash: "$2b$10$9S8X5hGlqK7GmPp7kxYCZeGRhf8PaBW1YuGRvW3HJxrZJ7g7bTHBe",
    name: "Demo User",
    subscription: "premium",
  }).returning();

  await db.insert(profilesTable).values({
    userId: user.id,
    name: "Demo",
    isKids: false,
    language: "en",
  });

  console.log("✓ Created demo user: demo@histream.tv / password123");
}

await client.end();
console.log("✅ Seeding complete!");
