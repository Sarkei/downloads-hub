/**
 * Geräteerkennung am User-Agent. Absichtlich grob: es gibt genau zwei
 * Zielsysteme (Windows, Android) und alles andere bekommt keine Knöpfe.
 */

export type System = 'android' | 'windows' | 'andere';

export function erkenneSystem(userAgent: string | undefined | null): System {
  const ua = (userAgent ?? '').toLowerCase();
  if (ua === '') return 'andere';
  if (ua.includes('android')) return 'android';
  if (ua.includes('windows')) return 'windows';
  return 'andere';
}

/** Überschrift und Unterzeile passend zum erkannten System. */
export function systemText(system: System): { titel: string; unterzeile: string } {
  switch (system) {
    case 'android':
      return {
        titel: 'Apps für dein Android-Gerät',
        unterzeile: 'Erkannt: Android. Zur Auswahl steht je App die aktuelle APK.',
      };
    case 'windows':
      return {
        titel: 'Apps für deinen Windows-PC',
        unterzeile: 'Erkannt: Windows. Zur Auswahl stehen Installer und portable Fassung.',
      };
    default:
      return {
        titel: 'Apps für Windows und Android',
        unterzeile:
          'Dieses System wird nicht unterstützt. Downloads gibt es für Windows und Android.',
      };
  }
}

/** Wird die Systemangabe im Query-Parameter ?system= akzeptiert? */
export function ausParameter(wert: unknown): System | null {
  if (wert === 'windows' || wert === 'android' || wert === 'andere') return wert;
  return null;
}
