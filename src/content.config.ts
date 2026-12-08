import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One entry per game in src/content/games/<slug>.md. The slug becomes the URL: /<slug>/.
// Home page, /games/ and each game page are built from these entries.
const games = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/games' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        subtitle: z.string(),
        tagline: z.string(),
        summary: z.string(),
        status: z.enum(['in-development', 'coming-soon', 'released']),
        order: z.number(),
        featured: z.boolean().default(false),
        genres: z.array(z.string()),
        platforms: z.array(z.enum(['Android', 'iOS', 'Web'])),
        storeUrl: z.string().url().optional(),
        privacyUrl: z.string(),
        accent: z.string(),
        icon: image(),
        cover: image(),
        heroBack: image().optional(),
        heroFront: image().optional(),
        facts: z.array(z.object({ value: z.string(), label: z.string() })),
        features: z.array(z.object({ title: z.string(), text: z.string() })),
        mixes: z
          .array(z.object({ a: z.string(), b: z.string(), result: z.string(), label: z.string(), color: z.string() }))
          .default([]),
        screenshots: z.array(z.object({ src: image(), alt: z.string(), caption: z.string(), text: z.string(), tint: z.string().default('#e9e3d6') })),
        worlds: z.array(z.object({ name: z.string(), image: image() })).default([]),
      })
      .refine((g) => g.status !== 'released' || !!g.storeUrl, {
        message: 'A released game needs a storeUrl',
        path: ['storeUrl'],
      }),
});

export const collections = { games };
