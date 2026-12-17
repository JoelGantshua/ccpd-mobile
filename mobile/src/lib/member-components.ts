export const memberComponents = [
  ['Institution parlementaire', 'Taasisi ya bunge'],
  ['Autorité provinciale / locale', 'Mamlaka ya jimbo / eneo'],
  ['Société civile', 'Asasi za kiraia'],
  ['Autorité coutumière', 'Mamlaka ya jadi'],
  ['Confession religieuse', 'Jumuiya ya dini'],
  ['Enseignement / Recherche', 'Elimu / Utafiti'],
  ['Secteur économique', 'Sekta ya uchumi'],
  ['Secteur de la santé', 'Sekta ya afya'],
  ['Autre', 'Nyingine'],
];

export function isMemberComponent(value: string): boolean {
  return memberComponents.some(([component]) => component === value);
}
