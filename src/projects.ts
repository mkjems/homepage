export interface Project {
  slug: string;
  name: string;
  url: string;
  host: string;
  /** Theme hue for this project's accents (see glow-ui --glow-h). */
  hue: number;
  genre: string;
  players: string;
  /** Label for `players`, "Players" unless set. */
  playersLabel?: string;
  /** Button verb, "Play" unless set. */
  action?: string;
  description: string;
  alt: string;
}

export const projects: Project[] = [
  {
    slug: "pool",
    name: "Pool",
    url: "https://pool.mkjems.dk/",
    host: "pool.mkjems.dk",
    hue: 218,
    genre: "Cue sport",
    players: "vs. computer or a friend",
    description:
      "8-ball with real physics on a table seen from above. Play the computer at three levels, a friend on the same device, or a friend online with a link. Voice chat with your friend.",
    alt: "Pool table seen from above: the cue lined up behind the white ball beside the broken rack, a few balls spread across the green cloth.",
  },
  {
    slug: "meet",
    name: "Meet",
    url: "https://meet.mkjems.dk/",
    host: "meet.mkjems.dk",
    hue: 218,
    genre: "Video calls",
    players: "Up to 4",
    playersLabel: "People",
    action: "Open",
    description:
      "Video calls with audio, video, screen sharing and chat. Make a meeting, send the link, and the call goes browser to browser. No sign-up.",
    alt: "A Meet call with four people in a two-by-two grid, each a silhouette against a coloured wall, with the call controls along the bottom.",
  },
  {
    slug: "solitaire",
    name: "Solitaire",
    url: "https://solitaire.mkjems.dk/",
    host: "solitaire.mkjems.dk",
    hue: 218,
    genre: "Card game",
    players: "1 player",
    description:
      "Classic Klondike on a green felt table. Draw one or three, numbered deals, hints and unlimited undo, on desktop or phone.",
    alt: "Solitaire table: the stock and four empty ace piles on top, seven tableau columns with their top cards turned face up.",
  },
  {
    slug: "hex",
    name: "Hex",
    url: "https://hex.mkjems.dk/",
    host: "hex.mkjems.dk",
    hue: 218,
    genre: "Board game",
    players: "1 player",
    description:
      "The classic connection game. Join your two edges with an unbroken chain before the computer joins its two. Five board sizes, five levels, and a hint when you are stuck.",
    alt: "Hex board on a dark background: red and blue stones tangled across the middle of a slanted grid of hexagons with red and blue edges.",
  },
  {
    slug: "frontlines",
    name: "Frontlines",
    url: "https://frontlines.mkjems.dk/",
    host: "frontlines.mkjems.dk",
    hue: 218,
    genre: "Strategy",
    players: "Campaign or vs. a friend",
    description:
      "Two kingdoms, one river. You never command a soldier: you draw the roads they march on, and the armies sort out the rest.",
    alt: "Frontlines map: blue towns on the left, red towns on the right, a river with two bridges between them.",
  },
  {
    slug: "gunfight",
    name: "Gunfight",
    url: "https://gunfight.mkjems.dk/",
    host: "gunfight.mkjems.dk",
    hue: 218,
    genre: "Arcade duel",
    players: "2 players",
    description:
      "A two-player shootout in the spirit of 1975 arcade cabinets. Pixel cowboys, six bullets each and a high-score table, played with the keyboard.",
    alt: "Gunfight title screen: two yellow pixel cowboys facing each other with the keyboard controls between them.",
  },
  {
    slug: "multiplayer",
    name: "Multiplayer",
    url: "https://multiplayer.mkjems.dk/",
    host: "multiplayer.mkjems.dk",
    hue: 218,
    genre: "Real-time arena",
    players: "Up to 8",
    description:
      "A live lobby for small real-time games. Pick a name, join Dot Arena or Speed Race and move, aim and shoot with everyone else in the room.",
    alt: "Multiplayer arena: a blue player dot among grey angular rocks and green walls, with ammo and kills in the corner.",
  },
  {
    slug: "mastermind",
    name: "Mastermind",
    url: "https://mastermind.mkjems.dk/",
    host: "mastermind.mkjems.dk",
    hue: 218,
    genre: "Logic puzzle",
    players: "1 player",
    description:
      "The code-breaking board game. Crack the hidden colours in ten guesses, or set the code yourself and watch an algorithm solve it.",
    alt: "Mastermind board with six rows of coloured pegs and red and white feedback pins.",
  },
];
