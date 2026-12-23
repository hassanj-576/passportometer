import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { COUNTRIES } from "../src/shared/countries.ts";
import { isCorrect } from "../src/shared/marking.ts";
import type { Question } from "../src/shared/types.ts";

const load = (code: string) => JSON.parse(readFileSync(`public/questions/${code}.json`, "utf8")) as Question[];
const ask = (code: string, words: string) => {
  const found = load(code).filter((q) => q.text.includes(words));
  expect(found, words).toHaveLength(1);
  return found[0]!;
};

// Every game takes 3 easy, 4 medium and 3 hard, so small groups would come round again quickly.
// The best-known countries get 100 questions; the rest get enough for three games without a repeat.
const FAMOUS = "ae ar au bd br ca co de eg es fr gb gh gr id ie in it jp ke kr lk ma mx my ng nl np nz ph pk pl pt sa se th tr us vn za".split(" ");
test.each(COUNTRIES.filter((c) => c.ready))("$name has enough questions at every level", ({ code }) => {
  const [total, easy, medium, hard] = FAMOUS.includes(code) ? [100, 30, 30, 18] : [30, 9, 12, 9];
  const questions = load(code);
  const count = (level: string) => questions.filter((q) => q.difficulty === level).length;
  expect(questions.length).toBeGreaterThanOrEqual(total!);
  expect(count("easy")).toBeGreaterThanOrEqual(easy!);
  expect(count("medium")).toBeGreaterThanOrEqual(medium!);
  expect(count("hard")).toBeGreaterThanOrEqual(hard!);
});

test.each([
  ["in", "drafted India's constitution", ["Dr. B. R. Ambedkar", "babasaheb", "Ambedker"]],
  ["in", "100 international centuries", ["sachin", "Tendulker", "Sachin Tendulkar"]],
  ["in", "Missile Man", ["APJ Abdul Kalam", "kalam", "Dr Abdul Kalam"]],
  ["in", "potato patty in a bun", ["vada pao", "wada pav", "vadapav"]],
  ["in", "Father of the Nation", ["Mahatma Gandhi", "Ghandi", "bapu"]],
  ["us", "I Have a Dream", ["Martin Luther King Jr.", "MLK", "Martin Luther King", "Dr. King"]],
  ["us", "gave women the right", ["19", "nineteenth", "the 19th amendment"]],
  ["us", "chocolate, marshmallow", ["smores", "s'more", "Smore"]],
  ["us", "Model T", ["Henry Ford", "ford"]],
  ["us", "Supreme Court", ["Sandra Day O'Connor", "OConnor", "Sandra Day OConnor"]],
  ["gb", "Bannockburn", ["Robert the Bruce", "robert bruce", "the Bruce"]],
  ["gb", "perfect sixes", ["Torvill and Dean", "torvil and dean"]],
  ["gb", "worked out gravity", ["Sir Isaac Newton", "newton"]],
  ["gb", "London Underground", ["tube", "The Tube"]],
  ["gb", "beheaded in 1649", ["King Charles I", "Charles the First"]],
  ["ng", "spicy tomato rice", ["jollof", "jollof rice", "jolof"]],
  ["ng", "head of the World Trade", ["Ngozi Okonjo-Iweala", "okonjo iweala", "Ngozi"]],
  ["ng", "steamed bean pudding", ["moin moin", "moimoi", "moi-moi"]],
  ["ng", "ruled Nigeria", ["UK", "The British", "Great Britain", "england"]],
  ["ph", "eight weight divisions", ["pacman", "Pacquaio", "Manny Pacquiao"]],
  ["ph", "defeated Magellan", ["lapu lapu", "Lapulapu"]],
  ["ph", "national hero", ["Dr. José Rizal", "rizal"]],
  ["ph", "shaved-ice", ["halo halo", "halohalo"]],
  ["bd", "national fish", ["ilish", "hilsha", "Ilish fish"]],
  ["bd", "youngest Test centurion", ["Mohammad Ashraful", "ashraful"]],
  ["bd", "tamarind water", ["phuchka", "pani puri", "fuchka"]],
  ["ca", "cheese curds", ["poutine", "putine"]],
  ["ca", "knitted winter hat", ["tuque", "touque", "a toque"]],
  ["ca", "smallest province", ["Prince Edward Island", "pei", "P.E.I."]],
  ["au", "99.94", ["Sir Donald Bradman", "the don", "bradman"]],
  ["au", "breaded chicken", ["parmi", "chicken parma", "parmigiana"]],
  ["au", "giant red rock", ["Ayers Rock", "uluru"]],
  ["id", "slow-cooked spicy beef", ["rendang", "randang"]],
  ["id", "first president", ["Soekarno", "bung karno"]],
  ["id", "colours are on the flag", ["white and red", "merah putih", "red & white"]],
  ["ke", "wildebeest migration", ["masai mara", "the mara", "Maasai Mara"]],
  ["ke", "Petals of Blood", ["Ngugi wa Thiong'o", "ngugi"]],
  ["ke", "launched in 2007", ["mpesa", "m pesa", "M-PESA"]],
  ["za", "hollowed loaf", ["bunny chow", "bunnychow"]],
  ["za", "first human heart", ["Christiaan Barnard", "barnard"]],
  ["za", "traffic lights", ["robot", "robots"]],
  ["lk", "800 Test wickets", ["Murali", "Muttiah Muralitharan", "muralidharan"]],
  ["np", "fish's tail", ["machhapuchhre", "Fishtail"]],
  ["tr", "first president", ["Ataturk", "Mustafa Kemal", "atatürk"]],
  ["ae", "ski slope", ["Mall of the Emirates", "emirates mall"]],
  ["eg", "world champion at 20", ["Nour El Sherbini", "el sherbiny"]],
  ["sa", "peace be upon you", ["assalamu alaikum", "salam", "As-salamu alaykum"]],
  ["ma", "cone-lidded dish", ["tajine", "Tagine"]],
  ["gh", "trickster spider", ["Ananse", "Kwaku Ananse", "anansi"]],
  ["jp", "both pitches and hits", ["Shohei Ohtani", "otani"]],
  ["kr", "2022?", ["Son", "Son Heung-min", "heung min son"]],
  ["my", "twin skyscrapers", ["Twin Towers", "Petronas Twin Towers", "KLCC"]],
  ["th", "Full Moon Party", ["Koh Phangan", "ko pha ngan"]],
  ["vn", "baguette sandwich", ["banh mi", "Bánh mì"]],
  ["mx", "famous unibrow", ["Frida Kahlo", "frida"]],
  ["br", "Corcovado", ["Christ the Redeemer", "Cristo Redentor"]],
  ["ar", "Hand of God", ["maradona", "Diego Armando Maradona", "Maradonna"]],
  ["fr", "prehistoric paintings", ["lascaux", "Lascaux caves", "lascau"]],
  ["de", "Oktoberfest", ["München", "munich", "Munchen"]],
  ["es", "melting clocks", ["dali", "Salvador Dalí", "Dalì"]],
  ["it", "pick me up", ["tiramisu", "Tiramisù", "tiramasu"]],
  ["nl", "Sunflowers", ["van gogh", "Vincent van Gogh", "Van Goch"]],
  ["pt", "custard tart", ["nata", "pasteis de nata", "pastel de belem"]],
  ["co", "scorpion kick", ["higuita", "Rene Higuita", "Higita"]],
  ["ie", "black stout", ["guinness", "Guiness"]],
  ["pl", "polonaises", ["chopin", "Fryderyk Chopin", "Shopin"]],
  ["se", "Villa Villekulla", ["pippi", "Pippi Longstocking", "Pipi"]],
  ["gr", "Greek Freak", ["giannis", "Antetokounmpo", "Yannis"]],
  ["nz", "Everest", ["hillary", "Sir Edmund Hillary", "Hilary"]],
  ["iq", "Which grilled river", ["masgoof"]],
  ["sy", "Which northern city", ["halab"]],
  ["ye", "What curved dagger", ["jambiya"]],
  ["af", "What are the two official", ["farsi"]],
  ["mn", "Who united the tribes", ["chinggis khan", "gengis khan"]],
  ["ir", "What is the main language", ["farsi"]],
  ["cn", "What is the capital", ["peking"]],
  ["tw", "Which milky drink", ["boba"]],
  ["il", "Which salty lake", ["the dead sea"]],
  ["ps", "Which cross-stitch", ["tatriz"]],
  ["kz", "What is the \"five", ["beshparmak"]],
  ["uz", "What rice, carrot", ["pilav", "osh"]],
  ["kg", "Which huge lake", ["issyk kul"]],
  ["tj", "Which mountains are", ["the pamirs"]],
  ["tm", "What nickname does", ["gates of hell"]],
  ["om", "Which sultan ruled", ["sultan qaboos"]],
  ["qa", "Which news channel", ["aljazeera"]],
  ["bh", "Which bridge links", ["king fahd causeway"]],
  ["kw", "What spiced rice", ["majboos"]],
  ["jo", "Which rose-red", ["petra"]],
  ["lb", "Which chickpea and", ["humus"]],
  ["dz", "What is the capital", ["alger"]],
  ["tn", "Which red chilli", ["harisa"]],
  ["ly", "Which colonel ruled", ["gadaffi"]],
  ["sd", "Which two rivers", ["the nile"]],
  ["ss", "What record does", ["newest"]],
  ["fj", "Which word means hello", ["ni sa bula"]],
  ["pg", "Which English-based language", ["pidgin"]],
  ["sb", "Which future US president", ["jfk"]],
  ["vu", "Which volcano can you", ["mt yasur"]],
  ["ws", "What is the capital", ["appia"]],
  ["to", "What is the capital", ["nukualofa"]],
  ["ki", "What is the capital", ["south tarawa"]],
  ["nr", "Which district holds", ["yaren district"]],
  ["fm", "Which lagoon is", ["truk lagoon"]],
  ["pw", "Which stingless animals", ["jelly fish"]],
  ["sg", "Which street food centres", ["hawker center", "hawker centres"]],
  ["kh", "Which giant temple", ["ankor wat", "angkor"]],
  ["mv", "What are the ring-shaped", ["atoll"]],
  ["bt", "Which chilli and cheese", ["ema datse"]],
  ["la", "Which rice is eaten", ["glutinous rice"]],
  ["mm", "What was the country", ["burma"]],
  ["ag", "How many beaches", ["365"]],
  ["lc", "Which two volcanic", ["the pitons"]],
  ["gt", "Which ancient people", ["mayans", "maya"]],
  ["cr", "Which two-word phrase", ["pura vida"]],
  ["pa", "Which waterway", ["the panama canal", "canal"]],
  ["sv", "Which stuffed corn", ["pupusas"]],
  ["bs", "Which island chain has", ["exumas"]],
  ["bb", "Which singer of \"Umbrella\"", ["rihana", "rihanna"]],
  ["mc", "Which Hollywood star", ["grace kelly", "kelly"]],
  ["li", "Which river is the western", ["the rhine", "rhein"]],
  ["sm", "Which country surrounds", ["italy", "italia"]],
  ["ad", "Which mountains is", ["pyrenees", "pyranees"]],
  ["cl", "Which island has giant stone", ["easter island", "Rapa Nui"]],
  ["pe", "Which lost city sits", ["machu pichu", "machupicchu"]],
  ["ve", "Which is the world's highest", ["salto angel", "angel falls"]],
  ["jm", "Who is the world's fastest", ["bolt", "ussain bolt"]],
  ["cu", "What rolled product", ["cuban cigars", "cigar"]],
  ["uy", "Which herbal drink", ["yerba mate", "mate"]],
  ["tt", "Which street breakfast", ["double", "doubles"]],
  ["do", "Which mashed plantains", ["mangu"]],
  ["al", "fought the Ottomans", ["Skanderbeg", "Skenderbeu"]],
  ["ba", "Bosnian Diamond", ["dzeko", "Edin Dzeko"]],
  ["ge", "twisted knob", ["khinkali", "Hinkali"]],
  ["am", "Chop Suey", ["System of a Down", "SOAD"]],
  ["mt", "classic snack", ["pastizzi", "Pastizz"]],
  ["az", "Running Scared", ["Ell and Nikki"]],
  ["by", "2015 Nobel", ["Alexievich", "Svetlana Alexievich"]],
  ["be", "Snowy", ["tintin", "Tin Tin"]],
  ["ch", "20 major", ["federer", "Roger Federer", "Fedrer"]],
  ["dk", "bronze sea girl", ["the little mermaid", "Little Mermaid"]],
  ["fi", "Iceman", ["Raikkonen", "Kimi Raikkonen", "Raikonen"]],
  ["cz", "statue-lined bridge", ["charles bridge", "Karluv most"]],
  ["hr", "2018 Ballon", ["modric", "Luka Modrić"]],
  ["is", "stopped European", ["Eyjafjallajokull", "Eyjafjallajökull"]],
])("%s: %s accepts natural answers", (code, words, typed) => {
  for (const t of typed) expect(isCorrect(ask(code, words), t), t).toBe(true);
});

test.each([
  ["in", "Missile Man", ["Abdus Salam", "Salam"]],
  ["in", "nicknamed The Wall", ["KL Rahul"]],
  ["us", "walk on the Moon", ["Buzz Aldrin", "Lance Armstrong"]],
  ["us", "Satchmo", ["Neil Armstrong"]],
  ["gb", "beheaded in 1649", ["Charles II", "Charles III"]],
  ["gb", "had six wives", ["Henry VII", "Henry V"]],
  ["gb", "Lord Protector", ["Thomas Cromwell"]],
  ["ng", "first president", ["Balewa", "Awolowo"]],
  ["ph", "fiery general", ["Juan Luna"]],
  ["ph", "Spoliarium", ["Antonio Luna"]],
  ["bd", "national poet", ["Tagore"]],
  ["ca", "The Great One", ["Mario Lemieux"]],
  ["au", "capital of Australia", ["Sydney", "Melbourne"]],
  ["id", "exploded in 1883", ["Tambora"]],
  ["ke", "first president", ["Uhuru Kenyatta", "Moi"]],
  ["za", "national rugby team", ["Proteas"]],
  ["tr", "capital of Türkiye", ["Istanbul"]],
  ["ae", "ski slope", ["Dubai Mall"]],
  ["sa", "170-kilometre", ["Neom"]],
  ["jp", "raw fish without rice", ["Sushi"]],
  ["mx", "boy in a barrel", ["Chespirito"]],
  ["br", "capital of Brazil", ["Rio de Janeiro"]],
  ["fr", "1998 final", ["Thierry Henry"]],
  ["es", "14 French Opens", ["Alcaraz"]],
  ["nl", "seat of government", ["Amsterdam"]],
  ["ie", "2002 World Cup camp", ["Robbie Keane"]],
  ["se", "Casablanca", ["Ingmar Bergman"]],
])("%s: %s refuses look-alikes", (code, words, typed) => {
  for (const t of typed) expect(isCorrect(ask(code, words), t), t).toBe(false);
});

test("no question refuses its own answers or accepts a listed look-alike", () => {
  for (const { code } of COUNTRIES.filter((c) => c.ready))
    for (const q of load(code)) {
      for (const right of [q.answer, ...q.accept]) expect(isCorrect(q, right), `${q.id} ${right}`).toBe(true);
      for (const wrong of q.reject) expect(isCorrect(q, wrong), `${q.id} ${wrong}`).toBe(false);
    }
});
