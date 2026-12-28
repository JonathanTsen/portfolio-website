// The page as a bus route: one stop per section, from today back to the first job. Names, dates and papers come
// from resume.ts. What is told here is a few scraps of paper per stop, each a number or a title and one line; the
// full bullets stay in resume.ts and the PDF, so keep the facts in step.
import type { ShotId } from '../island/island';
import { PUBLICATIONS, type LogoKey, type Publication } from './resume';

/** A sheet of coloured card: ground, text, and the strips glued on it (with the text on those). */
export interface Card {
  bg: string;
  ink: string;
  hi: string;
  on: string;
}
interface Figure {
  what: string;
  /** Printed text and length of each paper strip, as a share of `full`. */
  from?: [text: string, value: number];
  to: [text: string, value: number];
  full: number;
}
/** What a scrap of paper looks like. */
type Cutout = 'note' | 'stamp' | 'ticket' | 'tag' | 'graded' | 'bill';
interface Scrap {
  cut: Cutout;
  /** Colour of the paper; cream when left out. */
  tone?: 'yellow' | 'red' | 'blue' | 'green' | 'sky';
  /** A number or grade, set large. */
  big?: string;
  head?: string;
  body?: string;
  /** Lines of a bill, ticked off. */
  lines?: string[];
  /** Takes the whole width of the sheet. */
  wide?: boolean;
}
interface Stop {
  id: string;
  shot: ShotId;
  card: Card;
  /** The company sign; left out when the stop continues the one before it. */
  logo?: LogoKey;
  title?: string;
  figures?: Figure[];
  scraps?: Scrap[];
  paper?: Publication;
  /** The ticket to Comunidade 757, the page in Portuguese for people who want to go the same way. */
  invite?: boolean;
}
const paper = (id: Publication['id']) => PUBLICATIONS.find((p) => p.id === id)!;

// The cards go down the island: brick at the summit, then ochre, yellow and green, like the ground itself.
const dark = (bg: string): Card => ({ bg, ink: '#ffffff', hi: '#ffcf4a', on: '#2b1a10' });
const light = (bg: string): Card => ({ bg, ink: '#1c2a26', hi: '#b5301c', on: '#ffffff' });
export const SEA = dark('#0f4a5e');
export const LAST = dark('#b5301c');

export const STOPS: Stop[] = [
  {
    id: 'labrynth',
    shot: 'nuclear',
    card: dark('#7d3b27'),
    logo: 'labrynth',
    title: 'Nuclear licensing',
    figures: [
      {
        what: 'QA score of report sections drafted by nine agents',
        from: ['74', 74],
        to: ['94', 94],
        full: 100,
      },
    ],
    scraps: [
      {
        cut: 'stamp',
        tone: 'yellow',
        big: '~50%',
        body: 'less review time on 500-page documents, by the client’s estimate',
      },
      { cut: 'graded', big: 'B+/A-', body: 'The client’s grade for our first drafted section' },
      {
        cut: 'note',
        tone: 'sky',
        head: 'A small pilot became the contract',
        body: 'Their engineer rated my assistant 90–95% correct.',
        wide: true,
      },
    ],
  },
  {
    id: 'permits',
    shot: 'permits',
    card: dark('#a04a2a'),
    title: 'Building permits',
    figures: [
      { what: 'LLM cost per permit application', from: ['100%', 100], to: ['5%', 5], full: 100 },
      { what: 'Time to check the building code', from: ['35 min', 35], to: ['5 min', 5], full: 35 },
    ],
    scraps: [
      { cut: 'stamp', tone: 'green', big: '87%', body: 'accurate against the city’s own labels' },
      { cut: 'note', big: '334', body: 'cities in the Red Tape Index, the permit ranking I built' },
      {
        cut: 'ticket',
        tone: 'yellow',
        head: 'White House permitting expo',
        body: 'Labrynth was one of 50 companies picked. I ran the live demo.',
        wide: true,
      },
    ],
  },
  {
    id: 'platform',
    shot: 'platform',
    card: light('#e39150'),
    title: 'Keeping it all running',
    scraps: [
      {
        cut: 'note',
        tone: 'red',
        big: '28%',
        body: 'of sign-ins were failing. I found the root cause and made login fail gracefully.',
        wide: true,
      },
      {
        cut: 'bill',
        head: 'One huge file, three AWS limits',
        lines: ['Memory', 'Bedrock throttling', '15-minute Lambda cap'],
      },
      {
        cut: 'tag',
        tone: 'blue',
        head: 'Export-control compliant',
        body: 'Every model on Bedrock, our own KMS keys, all in Terraform.',
      },
    ],
  },
  {
    id: 'ceia',
    shot: 'ceia',
    card: light('#eeb158'),
    logo: 'ceia',
    figures: [
      { what: 'Accuracy of a health-plan approval agent', from: ['66%', 66], to: ['82%', 82], full: 100 },
    ],
    scraps: [
      {
        cut: 'note',
        tone: 'blue',
        big: '6',
        body: 'people I led on EnergyGPT, AI for Brazil’s power sector',
      },
      { cut: 'stamp', big: '~300K', body: 'articles collected in three weeks to train a Brazilian LLM' },
      {
        cut: 'ticket',
        tone: 'green',
        head: 'A small model ahead of GPT-4o',
        body: 'Llama 3.1 8B, fine-tuned on 140K examples and put in production.',
        wide: true,
      },
    ],
  },
  {
    id: 'advent',
    shot: 'advent',
    card: light('#f3cb6e'),
    logo: 'advent',
    figures: [
      {
        what: 'Broken scrapers at a company that collects 22M bills a year',
        from: ['16%', 16],
        to: ['8%', 8],
        full: 16,
      },
    ],
    scraps: [
      { cut: 'ticket', tone: 'blue', big: '3', body: 'buy or sell decisions backed by my analyses' },
      { cut: 'tag', big: '146', body: 'hires in two months, from automated LinkedIn outreach' },
    ],
  },
  {
    id: 'zyte',
    shot: 'zyte',
    card: light('#f2dc8c'),
    logo: 'zyte',
    scraps: [
      {
        cut: 'note',
        tone: 'red',
        head: 'Crawlers that had to run every day',
        body: 'Built in Scrapy, with Sentry and Spidermon watching for failures.',
        wide: true,
      },
    ],
  },
  {
    id: 'ita',
    shot: 'ita',
    card: light('#dfe095'),
    logo: 'ita',
    scraps: [
      {
        cut: 'note',
        tone: 'blue',
        head: 'Why is the data missing?',
        body: 'My thesis: Hierarchical Classification of Missing Data Mechanisms.',
        wide: true,
      },
    ],
  },
  {
    id: 'uchicago',
    shot: 'uchicago',
    card: light('#bcd58b'),
    logo: 'uchicago',
    figures: [
      {
        what: 'Cost-effectiveness: a cloud V100 GPU, then a $99 Jetson Nano',
        from: ['1×', 1],
        to: ['19×', 19],
        full: 19,
      },
    ],
    scraps: [
      {
        cut: 'stamp',
        tone: 'yellow',
        big: '1 of 120',
        body: 'students in the CDAC Summer Lab. My model counted fish underwater.',
      },
    ],
    paper: paper('sc21'),
    invite: true,
  },
  {
    id: 'fiu',
    shot: 'fiu',
    card: light('#f0dca8'),
    logo: 'fiu',
    figures: [{ what: 'Accuracy telling mangrove, river and boundary apart', to: ['90%', 90], full: 100 }],
    scraps: [
      {
        cut: 'tag',
        tone: 'green',
        head: 'Eyes for a mangrove robot',
        body: 'An image classifier trained on satellite tiles.',
      },
      { cut: 'note', big: '~3%', body: 'of Miami’s mangroves lost in 2020–21, measured with it' },
    ],
  },
  {
    id: 'carino',
    shot: 'carino',
    card: light('#93c589'),
    logo: 'carino',
    figures: [{ what: 'Accuracy predicting sales up to a month ahead', to: ['81%', 81], full: 100 }],
    scraps: [
      {
        cut: 'ticket',
        tone: 'yellow',
        head: 'My first data job',
        body: 'Dashboards and analysis for the directors and the president.',
      },
      {
        cut: 'note',
        head: 'My first model in production',
        body: 'On AWS, with email alerts.',
      },
    ],
  },
  {
    id: 'school',
    shot: 'school',
    card: light('#ffc83a'),
    title: 'About that school bus',
    scraps: [
      {
        cut: 'note',
        body: 'It comes from a paper I co-wrote on planning school bus routes in Caraguatatuba, on the coast of São Paulo state.',
        wide: true,
      },
    ],
    paper: paper('sbpo2024'),
  },
];
