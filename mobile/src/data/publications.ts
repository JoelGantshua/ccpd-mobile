export type PublicationType = 'DOCUMENT' | 'DOCTRINE';

export type Publication = {
  id: string;
  type: PublicationType;
  title: string;
  description: string;
  publishedAt: string;
  url: string;
};

// Les publications officielles seront chargées depuis le site CCPD.
// Ne pas inventer de documents ni de doctrines.
export const publications: Publication[] = [];
