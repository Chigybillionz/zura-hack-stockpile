const translationLoaders = {
  English: () => import('./en.js'),
  Pidgin: () => import('./pidgin.js'),
  Efik: () => import('./efik.js'),
  Yoruba: () => import('./yoruba.js'),
  Igbo: () => import('./igbo.js'),
  Hausa: () => import('./hausa.js'),
};

export const supportedLanguages = Object.keys(translationLoaders);

export const isSupportedLanguage = (language) =>
  Object.hasOwn(translationLoaders, language);

export async function loadTranslations(language) {
  const load = translationLoaders[language] || translationLoaders.English;
  const module = await load();
  return module.default;
}
