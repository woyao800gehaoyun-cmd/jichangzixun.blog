import { defineCollection, z } from 'astro:content';

const articles = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    h1: z.string(),
    description: z.string(),
    answerFirst: z.string(),
    category: z.enum([
      '核心推荐',
      '低价与套餐',
      '免费试用',
      '线路与稳定',
      'IP专题',
      'AI专题',
      '客户端教程',
      '故障与避坑',
      '协议百科',
    ]),
    tags: z.array(z.string()),
    publishedAt: z.string(),
    updatedAt: z.string(),
    readingMinutes: z.number(),
    featured: z.boolean().default(false),
    schemaType: z.enum(['Article', 'BlogPosting', 'HowTo']).default('Article'),
    faqs: z
      .array(
        z.object({
          q: z.string(),
          a: z.string(),
        })
      )
      .default([]),
    relatedSlugs: z.array(z.string()).default([]),
  }),
});

export const collections = { articles };
