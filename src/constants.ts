import type { CategoryItem } from './types';

export const BOOTSTRAP_ADMIN_EMAIL = 'saimuma80@gmail.com';

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'technology', name: 'Technology', description: 'Software tools, developer platforms, cloud services, and tech hubs.', isActive: true, sortOrder: 1, isDefault: true },
  { id: 'business', name: 'Business', description: 'B2B companies, agencies, finance, consulting, and enterprise tools.', isActive: true, sortOrder: 2, isDefault: true },
  { id: 'education', name: 'Education', description: 'Online courses, universities, tutorials, and learning portals.', isActive: true, sortOrder: 3, isDefault: true },
  { id: 'shopping', name: 'Shopping', description: 'E-commerce storefronts, marketplaces, and direct-to-consumer brands.', isActive: true, sortOrder: 4, isDefault: true },
  { id: 'entertainment', name: 'Entertainment', description: 'Streaming, gaming, music, podcasts, and digital media.', isActive: true, sortOrder: 5, isDefault: true },
  { id: 'health', name: 'Health', description: 'Medical resources, fitness, nutrition, and wellness platforms.', isActive: true, sortOrder: 6, isDefault: true },
  { id: 'news', name: 'News', description: 'Independent journalism, global publications, and industry updates.', isActive: true, sortOrder: 7, isDefault: true },
  { id: 'sports', name: 'Sports', description: 'Live scores, sports clubs, leagues, and athletic communities.', isActive: true, sortOrder: 8, isDefault: true },
  { id: 'blog', name: 'Blog', description: 'Personal publications, essays, newsletters, and editorial journals.', isActive: true, sortOrder: 9, isDefault: true },
  { id: 'lifestyle', name: 'Lifestyle', description: 'Travel, food, home design, culture, and everyday inspiration.', isActive: true, sortOrder: 10, isDefault: true },
  { id: 'others', name: 'Others', description: 'Specialized directories, community initiatives, and unique web projects.', isActive: true, sortOrder: 11, isDefault: true },
];

export const LANGUAGES = [
  'English',
  'Bengali',
  'Spanish',
  'French',
  'German',
  'Arabic',
  'Hindi',
  'Portuguese',
  'Japanese',
  'Chinese',
  'Other',
];

export const COUNTRIES = [
  'Global',
  'United States',
  'Bangladesh',
  'United Kingdom',
  'India',
  'Canada',
  'Australia',
  'Germany',
  'France',
  'Japan',
  'Singapore',
  'United Arab Emirates',
  'Other',
];

export function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'category';
}

export function isValidSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getDisplayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
