// Die Checkliste lokal finden, auch bei typischen Suchbegriffen in den App-Sprachen.
export function wantsPassportGuide(query) {
  const q = String(query ?? '').toLocaleLowerCase('de').normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return /(?:^| )(?:reise ?passe?|kinder ?(?:reise ?)?passe?|reisepas|kinderreisepas|express ?pass|e ?pass|passports?|(?:загран)?паспорт[а-я]*|pasaport[\p{L}]*|جواز(?:ات)? سفر|جواز السفر)(?: |$)/u.test(q);
}
