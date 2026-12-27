export type WorkStyle = 'lightning' | 'deep' | 'branching' | 'visual' | 'organizer';

/** Everything on a canvas is a card. A step is a card too, so every view shows the same things. */
export type CardType = 'note' | 'idea' | 'decision' | 'question' | 'step' | 'list' | 'link' | 'file' | 'image';
export interface SubStep { id: string; name: string; done: boolean }
export interface Card {
  id: string;
  type: CardType;
  title: string;
  text: string;
  x: number;
  y: number;
  /** When it was made. */
  at?: number;
  /** A wider card, for long notes and pictures. */
  wide?: boolean;
  /** One of the card tints, when someone picks their own colour. */
  tint?: string;
  /** Steps: done, small enough for a low-energy day, who has it (nobody means you), when, and smaller steps. */
  done?: boolean;
  quick?: boolean;
  who?: string;
  by?: string;
  subs?: SubStep[];
  /** Lists: the lines that are ticked. */
  ticks?: number[];
  /** Pictures: a small copy, kept on this device. */
  preview?: string;
  /** The words on a call this came from. */
  from?: { call: string; line: string };
}
export type Join = [from: string, to: string];
export interface Phase { id: string; name: string; cards: Card[]; lines: Join[]; ink: number[][][] }
export interface FileRow { id: string; name: string; size: string; by: string; at: number; about?: string; preview?: string }
export interface Moment { what: string; at: number }
export interface Member { id: string; can: 'view' | 'edit' }
export interface Project {
  id: string;
  name: string;
  about: string;
  /** Whose work this is: a client, or one of your own companies. */
  company: string;
  kind: string;
  hue: Hue;
  phases: Phase[];
  /** The phase you were last in. */
  here: string;
  files: FileRow[];
  history: Moment[];
  people: Member[];
  parked?: boolean;
  /** When you last opened it, and when it last changed. */
  opened: number;
  /** The visit before this one, so catching up can say what you missed. */
  before?: number;
  changed: number;
  /** What you told yourself for next time. */
  note?: { text: string; at: number };
}
export const hues = ['indigo', 'aqua', 'amber', 'rose', 'violet', 'moss'] as const;
export type Hue = (typeof hues)[number];

export interface Idea {
  id: string;
  text: string;
  tag: string;
  at: number;
  how: 'typed' | 'spoken' | 'pasted' | 'call';
  /** Set once it has a home. */
  home?: { project: string; card: string };
}
export interface Person { id: string; name: string; role: string; email?: string }

export type Speaker = 'me' | 'others';
export interface SpokenLine { id: string; speaker: Speaker; /** seconds from the start */ at: number; text: string }
export type KeptKind = 'decision' | 'step' | 'idea' | 'question';
export interface Kept {
  id: string;
  line: string;
  kind: KeptKind;
  title: string;
  /** Where it should go. Null means Ideas. */
  project: string | null;
  /** For a step: a day that was named, and the person who said they would do it. */
  by?: string;
  who?: string;
  /** The card or idea it became. */
  placed?: { project: string | null; card: string };
}
export interface Call {
  id: string;
  title: string;
  at: number;
  seconds: number;
  language: string;
  /** Who is speaking when it isn't you. */
  other: string;
  lines: SpokenLine[];
  notes: string;
  kept: Kept[];
  /** How loud each stretch was, 0 to 1, for drawing the sound. */
  sound: number[];
  /** The project it seems to be about, or the one you chose. */
  project: string | null;
}
