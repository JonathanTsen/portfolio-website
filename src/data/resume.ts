// Single source of truth for everything the site says about me.
// Pages, the terminal and /resume.json all read from here.

export const PROFILE = {
  name: 'Jonathan Tsen',
  title: 'Senior AI Engineer',
  location: 'Brazil (remote, UTC-3)',
  email: 'dudujonathantsen@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jonathan-tsen/',
  linkedinLabel: 'linkedin.com/in/jonathan-tsen',
  github: 'https://github.com/JonathanTsen',
  githubLabel: 'github.com/JonathanTsen',
  resumePdf: '/resume.pdf',
  resumePdfName: 'Jonathan_Tsen_Resume_2026.pdf',
  resumeJson: '/resume.json',
  resumeJsonName: 'jonathan-tsen.resume.json',
  languages: ['English (fluent)', 'Portuguese (fluent)', 'Spanish (basic)'],
} as const;

export type LogoKey = 'labrynth' | 'ceia' | 'advent' | 'zyte' | 'uchicago' | 'fiu' | 'carino' | 'ita';

interface Role {
  logo: LogoKey;
  company: string;
  tag?: 'current' | 'education';
  role: string;
  when: string;
  where: string;
  /** For /resume.json; the page tells its own shorter version (stops.ts). */
  bullets: string[];
}

export const EXPERIENCE: Role[] = [
  {
    logo: 'labrynth',
    company: 'Labrynth',
    tag: 'current',
    role: 'Senior AI Engineer',
    when: 'May 2025 – now',
    where: 'California, USA · remote',
    bullets: [
      'Built the engine that checks every citation and engineering value in 500-page nuclear licensing documents against 150 GB of NRC, DOE and CFR sources, and shipped the beta a week early. The client estimated ~50% less review time.',
      "Turned a small paid pilot into the client's licensing contract with an engineering assistant (GraphRAG on Neo4j with page citations) that the client's engineer rated 90–95% correct.",
      'Cut LLM cost per building-code compliance check by 95% and run time by ~85% (35 → 5 min): sent ~90% less of the code to the model, cached the PDF, shrank outputs ~80% with TOON and routed chapters to benchmarked models.',
      "Reached 87% accuracy against the City of Lancaster, CA plan checker's own labels in an AI plan-check pilot.",
      'Made the platform export-control compliant on AWS: every model on Bedrock, customer-managed KMS keys, CloudTrail audit logs, US-only WAF and Cognito MFA, all in Terraform with CI/CD. Also shipped a GCP Cloud Run service with Pulumi.',
      "Kept production running: traced a login incident where 28% of sign-ins failed to its root cause and made login fail gracefully, and got the client's largest document through three AWS limits (memory, Bedrock throttling and the 15-minute Lambda cap).",
      'Built a 9-agent GraphRAG workflow that pre-drafts nuclear environmental report sections. Internal QA score went from 74 to 94, sources cited more than doubled, and the client graded the first section B+/A-.',
      'First engineer: built the Red Tape Index permit ranking (334 cities, 40 states), onboarded early hires, and ran the live demo when Labrynth was one of 50 companies picked for a White House permitting expo.',
    ],
  },
  {
    logo: 'ceia',
    company: 'CEIA – Center of Excellence in AI',
    role: 'Generative AI Research Team Lead',
    when: 'Aug 2023 – May 2025',
    where: 'Brazil · remote',
    bullets: [
      'Fine-tuned Llama 3.1 8B on 140K examples for a health-plan approval agent: accuracy went from 66% to 82%, ahead of the best of 8 off-the-shelf LLMs (GPT-4o). It went to production for the internal team.',
      'Scaled training-data collection for a Brazilian LLM from 10 universities to ~150: replaced one scraper per university with the Scopus database and gathered ~300,000 research articles in 3 weeks.',
      'Trained and improved LLMs, built RAG pipelines and developed AI agents for the energy and healthcare sectors.',
    ],
  },
  {
    logo: 'advent',
    company: 'Advent International',
    role: 'Data Science Associate',
    when: 'Jan 2023 – Jun 2023',
    where: 'New York, USA · remote',
    bullets: [
      'Built the analyses behind three buy/sell decisions, including a review study (5% → 51% share) that backed an acquisition.',
      'Halved broken bill scrapers (16% → 8%) at a portfolio company that collects 22M bills a year: added monitoring first, then used LLMs on the hardest sites.',
      "Automated LinkedIn outreach for a portfolio company's HR team and filled ~60% of its hard-to-fill tech roles (146 hires) in 2 months.",
    ],
  },
  {
    logo: 'zyte',
    company: 'Zyte',
    role: 'Web Scraper',
    when: 'Jul 2022 – Jan 2023',
    where: 'Cork, Ireland · remote',
    bullets: [
      'Production Scrapy crawlers, monitored with Sentry and Spidermon to catch and triage failures.',
    ],
  },
  {
    logo: 'uchicago',
    company: 'University of Chicago',
    role: 'Summer Research Assistant',
    when: 'May 2021 – Aug 2021',
    where: 'Chicago, USA',
    bullets: [
      'Trained a YOLOv4 model that counts fish underwater: 78% accuracy on a V100 GPU.',
      'Benchmarked V100, RTX 6000, P100 and K80 GPUs against an edge Jetson Nano: the Jetson was 19× more cost-effective, at 46% accuracy. Set up real-time data transfer from IoT devices to the cloud.',
      'Presented as a poster at SC21: "One Fish, Two Fish".',
    ],
  },
  {
    logo: 'fiu',
    company: 'Florida International University',
    role: 'Project Research Assistant',
    when: 'Feb 2021 – Oct 2021',
    where: 'Florida, USA · contract',
    bullets: [
      'Trained an image classifier (mangrove, river, boundary) on Landsat satellite tiles that reached 90% accuracy, and measured ~3% mangrove loss in Miami in 2020–21.',
    ],
  },
  {
    logo: 'carino',
    company: 'Carino Ingredientes',
    role: 'Data Scientist Intern',
    when: 'Jun 2020 – May 2021',
    where: 'Marília, SP, Brazil · internship',
    bullets: [
      "Created and automated the reports behind the company's dashboards.",
      'Ran exploratory analysis for the directors and the president of the company.',
      'Built a machine learning model that predicts sales up to a month ahead, with 81% accuracy, and deployed it on AWS (SageMaker Pipelines, API Gateway, SNS email alerts).',
    ],
  },
  {
    logo: 'ita',
    company: 'ITA – Instituto Tecnológico de Aeronáutica',
    tag: 'education',
    role: "Master's in Data Science",
    when: 'Jan 2022 – Dec 2026',
    where: 'Brazil · expected',
    bullets: [],
  },
];

export const SKILLS = {
  ai: [
    'Pydantic AI',
    'LangChain',
    'LlamaIndex',
    'Hugging Face',
    'Amazon Bedrock',
    'RAG / GraphRAG',
    'AI agents',
  ],
  ml_data: ['Python', 'SQL', 'PyTorch', 'TensorFlow', 'scikit-learn', 'pandas', 'Neo4j', 'Supabase'],
  cloud: [
    'AWS Lambda',
    'Step Functions',
    'S3',
    'Cognito',
    'GCP Cloud Run',
    'Terraform',
    'Pulumi',
    'Docker',
    'FastAPI',
  ],
} as const;

export interface Publication {
  id: 'thesis' | 'sbpo2024' | 'sc21';
  kind: 'paper' | 'poster' | 'thesis';
  venue: string;
  date: string;
  title: string;
  url?: string;
}

export const PUBLICATIONS: Publication[] = [
  {
    id: 'thesis',
    kind: 'thesis',
    venue: 'ITA · MSc',
    date: 'in progress · Dec 2026',
    title: 'Hierarchical Classification of Missing Data Mechanisms',
  },
  {
    id: 'sbpo2024',
    kind: 'paper',
    venue: 'SBPO 2024',
    date: 'Oct 2024',
    title:
      'Comparative analysis of the results of the genetic algorithm metaheuristic and the slime mold algorithm metaheuristic in school transportation routing optimization',
    url: 'https://proceedings.science/sbpo/sbpo-2024/trabalhos/comparative-analysis-of-the-results-of-the-genetic-algorithm-metaheuristic-and-t?lang=pt-br',
  },
  {
    id: 'sc21',
    kind: 'poster',
    venue: 'SC21 · ACM SRC',
    date: 'Nov 2021',
    title: 'One Fish, Two Fish: Choosing Optimal Edge Topologies for Real-Time Autonomous Fish Surveys',
    url: 'https://drive.google.com/file/d/1nbhDzBaL3RD9PTDictnftp80F-Scriys/view?usp=sharing',
  },
];

const education = EXPERIENCE.find((r) => r.tag === 'education');

// Shape of /resume.json (the "resume_json" terraform output).
export const RESUME = {
  name: PROFILE.name,
  title: PROFILE.title,
  location: PROFILE.location,
  links: { linkedin: PROFILE.linkedin, github: PROFILE.github, email: PROFILE.email },
  experience: EXPERIENCE.filter((r) => r.tag !== 'education').map((r) => ({
    company: r.company,
    role: r.role,
    period: r.when,
    location: r.where,
    highlights: r.bullets,
  })),
  education: education && { school: education.company, degree: education.role, period: education.when },
  publications: PUBLICATIONS.map((p) => ({ venue: p.venue, date: p.date, title: p.title, url: p.url })),
  skills: SKILLS,
  languages: PROFILE.languages,
};

// schema.org Person for the JSON-LD block in <head>.
export function personJsonLd(site: URL) {
  const current = EXPERIENCE.find((r) => r.tag === 'current');
  const schools: LogoKey[] = ['ita', 'uchicago', 'fiu'];
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PROFILE.name,
    jobTitle: PROFILE.title,
    url: site.href,
    image: new URL('og.jpg', site).href,
    email: `mailto:${PROFILE.email}`,
    sameAs: [PROFILE.linkedin, PROFILE.github],
    address: { '@type': 'PostalAddress', addressCountry: 'BR' },
    worksFor: current && { '@type': 'Organization', name: current.company },
    alumniOf: EXPERIENCE.filter((r) => schools.includes(r.logo)).map((r) => ({
      '@type': 'CollegeOrUniversity',
      name: r.company,
    })),
    knowsAbout: [...SKILLS.ai, ...SKILLS.cloud],
    knowsLanguage: ['en', 'pt', 'es'],
  };
}
