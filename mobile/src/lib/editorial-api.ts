import { apiRequest } from './api';

export type EditorialMode =
  | 'COMMITTEE'
  | 'POLITIQUE'
  | 'ECONOMIE';

export type ArticleCategory = 'POLITIQUE' | 'ECONOMIE';

export interface CommitteeMember {
  id: string;
  fullName: string;
  position: string;
  biography: string | null;
  photoKey: string | null;
  displayOrder: number;
  publishedAt: string | null;
  province: {
    id: string;
    name: string;
  } | null;
}

export interface EditorialArticle {
  id: string;
  title: string;
  summary: string;
  content?: string;
  category: ArticleCategory;
  coverImageKey: string | null;
  publishedAt: string | null;
}

export interface CommitteeResponse {
  success: boolean;
  total: number;
  items: CommitteeMember[];
}

export interface ArticlesResponse {
  success: boolean;
  items: EditorialArticle[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export function getCommittee() {
  return apiRequest<CommitteeResponse>('/committee');
}

export function getCommitteeMember(id: string) {
  return apiRequest<{
    success: boolean;
    member: CommitteeMember;
  }>(`/committee/${encodeURIComponent(id)}`);
}

export function getArticles(
  category: ArticleCategory,
  page = 1,
) {
  return apiRequest<ArticlesResponse>(
    `/articles?category=${category}&page=${page}`,
  );
}

export function getArticle(id: string) {
  return apiRequest<{
    success: boolean;
    article: EditorialArticle;
  }>(`/articles/${encodeURIComponent(id)}`);
}

export function getEditorialImageUrl(
  kind: 'committee' | 'articles',
  id: string,
  imageKey: string | null,
) {
  const base = process.env.EXPO_PUBLIC_API_URL;

  if (!base || !imageKey) return null;

  return (
    `${base.replace(/\/$/, '')}/${kind}/` +
    `${encodeURIComponent(id)}/image` +
    `?v=${encodeURIComponent(imageKey)}`
  );
}
