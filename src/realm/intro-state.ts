// Tiny shared intro flight progress — lets RealmScene stay lazy-loaded.

export const introProgress = { value: 1 };

export function setIntroProgress(p: number) {
  introProgress.value = p;
}
