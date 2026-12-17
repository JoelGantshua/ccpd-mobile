export const publicSections = {
  comite: {
    title: 'Le Comité',
    category: 'PRÉSENTATION INSTITUTIONNELLE',
    subtitle: 'Organisation et fonctionnement',
    description:
      'Un espace consacré à la présentation du CCPD Bloc Est RDC, à son organisation et à ses activités.',
  },
  politique: {
    title: 'Politique',
    category: 'THÉMATIQUES',
    subtitle: 'Dialogue et gouvernance',
    description:
      'Retrouvez les contenus et publications du CCPD consacrés aux questions politiques.',
  },
  economie: {
    title: 'Économie',
    category: 'THÉMATIQUES',
    subtitle: 'Développement économique',
    description:
      'Consultez les travaux et publications liés aux enjeux économiques du Bloc Est.',
  },
  documents: {
    title: 'Documents',
    category: 'RESSOURCES',
    subtitle: 'Bibliothèque documentaire',
    description:
      'Accédez aux documents et ressources rendus publics par le CCPD.',
  },
  doctrines: {
    title: 'Doctrines',
    category: 'RESSOURCES',
    subtitle: 'Textes de référence',
    description:
      'Consultez les doctrines et textes de référence publiés par le CCPD.',
  },
} as const;

export type PublicSectionSlug = keyof typeof publicSections;

export function isPublicSectionSlug(
  value: string,
): value is PublicSectionSlug {
  return Object.prototype.hasOwnProperty.call(
    publicSections,
    value,
  );
}
