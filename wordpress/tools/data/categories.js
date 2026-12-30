/**
 * The four categories of the dev branch and which tip belongs where. Tips are listed by the
 * first part of their name, so all versions of a tip ("Zavři oči: ...") share a category.
 * Starting point were the categories on feature/simplifyManagement (Body, Emotion, Thoughts,
 * SozialConnections); contradictory, missing and odd ones were decided by the text of the tip.
 * Only used for the import: afterwards editors change categories in WordPress.
 */
module.exports = [
  {
    slug: 'emoce', cs: 'Emoce', en: 'Emotion', color: '#ff6b9d',
    tips: ['Vnitřní kritik a Laskaváček', 'Laskavost k sobě i k druhým', 'Jak se právě teď cítím?', 'Reakce na emoce', 'Za co jsi vděčný/á?', 'Hudba jako lék', 'Přibliž se příjemným emocím', 'Dvě emoce najednou', 'Tři Já', 'Co se skrývá za hněvem', 'Surfuj na vlně emocí', 'Dovol si cítit se dobře', 'Zapoj zvědavost', 'Metafory pro emoce', 'Emoční soudce a emoční vědec'],
  },
  {
    slug: 'fyzicko', cs: 'Fyzičko', en: 'Physical', color: '#4ecdc4',
    tips: ['Zkontroluj si baterky', 'Otevři okno a dýchej', 'Zavři oči', 'Osvěž se vodou', 'Vyraž do lesa', 'Vyvážené jídlo', 'Potápěčský reflex', 'Vytřep emoce jako zajíc', 'Protáhni se', 'Dopřej si kvalitní spánek', 'Přidej si zeleninu', 'Zvedni se ze židle', 'Uvolni se dotekem dlaní', 'Ranní sluníčko', 'Vědomé jedení', 'Tvoř vlastníma rukama', 'Odlož pytel problémů', 'Rozhýbej se', 'Laskavý dotek'],
  },
  {
    slug: 'mentalko', cs: 'Mentálko', en: 'Mental', color: '#95e1d3',
    tips: ['Naplánuj si týden', 'Naplánuj si odpočinek', 'Ukotvi se v přítomném okamžiku', 'Technika 54321', 'Technika STOP', 'Udělej něco jinak', 'Čůrací tip', 'Musím, měl/a bych, chci', 'Místo musím můžu a chci', 'Vědomý šálek', 'Strážce brány', 'Mluv konkrétně', 'Vyhoď to z hlavy', 'Nech práci v práci', 'Když se mi nechce', 'Vnitřní pozorovatel', 'Nedělej nic', 'Co mám ve své moci', 'Myšlenky jako bouřka', 'Stres a tunelové vidění', 'Vypni autopilota', 'Energetický koktejl', 'Oslav malé úspěchy', 'Zaměř svou pozornost', 'Buď v tichu'],
  },
  {
    slug: 'socialko', cs: 'Sociálko', en: 'Social', color: '#ffa07a',
    tips: ['Ozvi se někomu blízkému', 'Malé věci pro vztahy', 'Řekni ano svým potřebám', 'Vyměň ALE za A'],
  },
];
