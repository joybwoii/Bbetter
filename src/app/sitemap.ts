import { MetadataRoute } from 'next';
import { getProducts, getCategories } from '@/lib/actions/firestore';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://bbetter.shop';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/search`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/track-order`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map(cat => ({
    url: `${BASE_URL}/category/${cat.id}`,
    lastModified: new Date(cat.createdAt || Date.now()),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map(product => ({
    url: `${BASE_URL}/product/${product.id}`,
    lastModified: new Date(product.updatedAt || product.createdAt || Date.now()),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
