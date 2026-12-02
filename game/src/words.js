// The word lists for MIRROR LEXICON. Every word and clue here is written for this game:
// common English words (no dictionary copied in) with one-line clues of our own.
// A PALINDROME reads the same forwards and backwards; a PAIR is two different words that are
// each other's reverse. The shadow row under the board shows the word backwards, so a pair pays
// twice: the word and its shadow are both real words.

export const PALINDROMES = [
  { word: 'LEVEL', clue: 'Flat ground — or a rank you climb to' },
  { word: 'RADAR', clue: 'It sees planes in the dark' },
  { word: 'MADAM', clue: 'A polite way to address her' },
  { word: 'REFER', clue: 'Point someone to the right page' },
  { word: 'CIVIC', clue: 'Of the city and its people' },
  { word: 'KAYAK', clue: 'A narrow boat you paddle yourself' },
  { word: 'ROTOR', clue: 'What spins above a helicopter' },
  { word: 'SOLOS', clue: 'Plays alone on stage' },
  { word: 'TENET', clue: 'A belief held firm' },
  { word: 'REVIVER', clue: 'One who brings something back to life' },
  { word: 'ROTATOR', clue: 'It turns, and turns, and turns again' },
  { word: 'DEIFIED', clue: 'Made into a god' },
  { word: 'REPAPER', clue: 'Wall it again with fresh sheets' },
  { word: 'REDDER', clue: 'More flushed than before' },
  { word: 'NOON', clue: 'Midday, when shadows vanish' },
  { word: 'EYE', clue: 'It watches, and blinks' },
  { word: 'WOW', clue: 'What you say when the mirror agrees' },
  { word: 'GIG', clue: 'A small boat — or a night on stage' },
];

export const PAIRS = [
  { word: 'LIVE', shadow: 'EVIL', clue: 'To be alive', shadowClue: 'wicked, and reversed' },
  { word: 'STAR', shadow: 'RATS', clue: 'A light in the night sky', shadowClue: 'rodents, in reverse' },
  { word: 'DRAWER', shadow: 'REWARD', clue: 'Where the socks sleep', shadowClue: 'what a hero earns' },
  { word: 'STRESSED', shadow: 'DESSERTS', clue: 'Tense to the very limit', shadowClue: 'the sweet course' },
  { word: 'DIAPER', shadow: 'REPAID', clue: 'A baby’s padding', shadowClue: 'paid back, backwards' },
  { word: 'SLOOP', shadow: 'POOLS', clue: 'A single-mast sailboat', shadowClue: 'places to swim' },
  { word: 'WOLF', shadow: 'FLOW', clue: 'It howls at the moon', shadowClue: 'what a river does' },
  { word: 'PARTS', shadow: 'STRAP', clue: 'Pieces of a machine', shadowClue: 'what holds it on' },
  { word: 'WARD', shadow: 'DRAW', clue: 'A hospital room', shadowClue: 'to sketch' },
  { word: 'LOOP', shadow: 'POOL', clue: 'It comes back around', shadowClue: 'a basin to swim in' },
  { word: 'MOOD', shadow: 'DOOM', clue: 'How you feel today', shadowClue: 'a grim fate' },
  { word: 'TIME', shadow: 'EMIT', clue: 'It ticks away', shadowClue: 'to give off' },
  { word: 'DEER', shadow: 'REED', clue: 'A forest grazer', shadowClue: 'a tall waterside grass' },
  { word: 'LEAP', shadow: 'PALE', clue: 'To jump high', shadowClue: 'washed-out white' },
  { word: 'PANS', shadow: 'SNAP', clue: 'Cooking vessels', shadowClue: 'a sudden crack' },
  { word: 'TEAM', shadow: 'MATE', clue: 'A crew that plays together', shadowClue: 'a partner' },
  { word: 'WON', shadow: 'NOW', clue: 'Victorious, past tense', shadowClue: 'this very moment' },
  { word: 'TAR', shadow: 'RAT', clue: 'Sticky black road stuff', shadowClue: 'a whiskered pest' },
];

/** Letters that are never in a target but look plausible on the rack, as decoys. */
export const DECOYS = 'BCFGHJKNQUVXYZ';

/** Favours to pick for the next run, shown on the end screen (3 cards, pick 1). */
export const FAVOURS = [
  { name: 'POLISHED GLASS', text: '+1 shard next run — the mirror forgives one more mistake' },
  { name: 'SILVER BACKING', text: 'Mirror flips cost 10, not 25 — flip freely' },
  { name: 'KEEN EYE', text: 'The first letter of every word is revealed' },
  { name: 'LONG CLOCK', text: '+10 seconds on every chamber clock' },
  { name: 'GOLDEN FRAME', text: 'Pair bonus +100 — shadows pay better' },
  { name: 'STEADY HAND', text: 'A wrong word costs no shard, once per run' },
];
