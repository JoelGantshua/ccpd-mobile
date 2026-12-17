import { apiRequest } from './api';

export type PublicationType = 'DOCUMENT' | 'DOCTRINE';

export type MobilePublication = {
  id: string;
  title: string;
  description: string | null;
  type: PublicationType;
  publishedAt: string | null;
};

export type PublicationsResponse = {
  success: boolean;
  items: MobilePublication[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export function getPublications(
  type: PublicationType,
  page = 1,
): Promise<PublicationsResponse> {
  return apiRequest<PublicationsResponse>(
    `/publications?type=${type}&page=${page}`,
  );
}


export type DoctrineVersion = {
  id: string;
  title: string;
};

export type MobileDoctrine = {
  number: number;
  title: string;
  courte: DoctrineVersion | null;
  integrale: DoctrineVersion | null;
};

export type DoctrinesResponse = {
  success: boolean;
  items: MobileDoctrine[];
  total: number;
};

export function getPublishedDoctrines(): Promise<DoctrinesResponse> {
  return apiRequest<DoctrinesResponse>(
    '/publications/doctrines',
  );
}

