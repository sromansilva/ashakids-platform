const familyMarkers = new Set([
  '[OBJETIVOS DEL PLAN]',
  '[ACTIVIDADES DEL PLAN]',
  '[RECOMENDACIONES PARA LA FAMILIA]',
]);
const familyFallback = '[RECOMENDACIONES PARA LA FAMILIA]\nTu terapeuta te explicará el plan en la próxima sesión.';

/**
 * Only explicitly identified family-facing sections are returned. Unmarked legacy
 * text, preambles and unknown sections cannot be classified safely and are omitted;
 * if no allowed section has content, return a neutral family-facing message.
 * Every bracketed heading is a boundary, including unknown or repeated headings.
 */
export function stripFamilyHiddenPlanSections(description: string | null): string | null {
  if (description == null) return null;
  const headings = [...description.matchAll(/^\[[^\]\r\n]+\][ \t]*\r?$/gm)];
  const sections = headings.flatMap((heading, index) => {
    const marker = heading[0].trim();
    const content = description.slice(heading.index! + heading[0].length, headings[index + 1]?.index ?? description.length).trim();
    return familyMarkers.has(marker) && content ? [`${marker}\n${content}`] : [];
  });
  return sections.length ? sections.join('\n\n') : familyFallback;
}
