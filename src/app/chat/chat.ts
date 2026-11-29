import { Component, ElementRef, HostListener, OnDestroy, viewChild } from '@angular/core';

type ChatRole = 'bot' | 'user';

type ChatChoice = {
  label: string;
  to: string;
};

type ChatLink = {
  label: string;
  href: string;
  external: boolean;
};

type ChatSample = {
  src: string;
  alt: string;
  caption: string;
};

type ChatStep = {
  say: string[];
  choices?: ChatChoice[];
  links?: ChatLink[];
  samples?: ChatSample[];
};

type ChatMessage = {
  role: ChatRole;
  text: string;
  samples?: ChatSample[];
};

const WHATSAPP = '917049898326';
const PHONE = '+918429245754';
const EMAIL = 'vishwakarmaakanshu@gmail.com';

const price = {
  personalAbout: '₹6,000',
  personalBlog: '₹10,000',
  personalGallery: '₹11,200',
  personalResume: '₹12,000',
  business: '₹14,000',
  businessForm: '₹18,000',
  landing: '₹4,800',
  landingForm: '₹7,200',
  portfolio: '₹8,000',
  portfolioCases: '₹14,000',
  portfolioResume: '₹11,200',
  webappDashboard: '₹24,000',
  webappAdmin: '₹32,000',
  webappCustom: '₹28,000',
  mobileOne: '₹32,000',
  mobileBoth: '₹48,000'
};

const hostingNote =
  'Hosting and the domain are separate from this price. I can set both up with the project and confirm the yearly hosting cost before anything starts.';

const sampleDesigns: Record<string, ChatSample[]> = {
  personal: [
    {
      src: 'chat-samples/sample-personal-dark.jpg',
      alt: 'Sample of a dark personal website with a portrait and a short menu',
      caption: 'Dark theme'
    },
    {
      src: 'chat-samples/sample-personal-light.jpg',
      alt: 'Sample of a light personal website with three article cards',
      caption: 'Light editorial'
    },
    {
      src: 'chat-samples/sample-personal-dark-work.jpg',
      alt: 'Next page of the same dark personal site, showing selected work',
      caption: 'Work page'
    }
  ],
  business: [
    {
      src: 'chat-samples/sample-business-navy.jpg',
      alt: 'Sample of a navy business website with three service cards',
      caption: 'Navy corporate'
    },
    {
      src: 'chat-samples/sample-business-navy-services.jpg',
      alt: 'Next page of the same navy business site, showing the services',
      caption: 'Services page'
    },
    {
      src: 'chat-samples/sample-business-navy-contact.jpg',
      alt: 'Next page of the same navy business site, with a contact form',
      caption: 'Contact page'
    }
  ],
  landing: [
    {
      src: 'chat-samples/sample-landing-coral.jpg',
      alt: 'Sample of a black landing page with a coral quote button',
      caption: 'Bold landing'
    },
    {
      src: 'chat-samples/sample-landing-coral-how.jpg',
      alt: 'Next page of the same landing site, showing three steps',
      caption: 'How it works'
    },
    {
      src: 'chat-samples/sample-landing-coral-quote.jpg',
      alt: 'Next page of the same landing site, with a quote form',
      caption: 'Quote form'
    }
  ],
  portfolio: [
    {
      src: 'chat-samples/sample-portfolio-dark.jpg',
      alt: 'Sample of a black portfolio with four project photos',
      caption: 'Dark gallery'
    },
    {
      src: 'chat-samples/sample-portfolio-light.jpg',
      alt: 'Sample of a light portfolio with two case studies',
      caption: 'Light case studies'
    },
    {
      src: 'chat-samples/sample-portfolio-dark-case.jpg',
      alt: 'Next page of the same dark portfolio, opening one project',
      caption: 'Case study'
    }
  ],
  webapp: [
    {
      src: 'chat-samples/sample-webapp-dark.jpg',
      alt: 'Sample of a dark web app dashboard with charts and a status table',
      caption: 'Dark dashboard'
    },
    {
      src: 'chat-samples/sample-webapp-light.jpg',
      alt: 'Sample of a light admin panel with filters and a user table',
      caption: 'Light admin'
    },
    {
      src: 'chat-samples/sample-webapp-dark-alerts.jpg',
      alt: 'Next screen of the same dark web app, showing the alerts list',
      caption: 'Alerts page'
    }
  ]
};

function wa(text: string): string {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
}

function mail(subject: string, body: string): string {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function quote(detail: string, brief: string, backTo: string, backLabel: string): ChatStep {
  const note = 'This is a starting range. I confirm the final price before any work starts.';
  const ask = `Hi Akanshu, ${brief} Please share the next step and a quote.`;
  return {
    say: [detail, hostingNote, note],
    links: [
      { label: 'WhatsApp this brief', href: wa(ask), external: true },
      { label: 'Email this brief', href: mail('Project quote', `Hi Akanshu,\n\n${brief}\n\nPlease share the next step and a quote.`), external: false }
    ],
    choices: [
      { label: backLabel, to: backTo },
      { label: 'Start over', to: 'welcome' }
    ]
  };
}

const steps: Record<string, ChatStep> = {
  talk: {
    say: [
      'You can reach me directly. WhatsApp is the fastest way to talk.',
      'WhatsApp +91-7049898326. Call +91-8429245754. Email vishwakarmaakanshu@gmail.com.'
    ],
    links: [
      { label: 'WhatsApp', href: wa('Hi Akanshu, I want to talk about a project.'), external: true },
      { label: 'Call', href: `tel:${PHONE}`, external: false },
      { label: 'Email', href: mail('Hello', 'Hi Akanshu,\n\nI want to talk about a project.'), external: false }
    ],
    choices: [{ label: 'Start over', to: 'welcome' }]
  },
  welcome: {
    say: ['Hi. I can help you choose a website, web app, mobile app, or portfolio, and show a starting price. You can also talk to me directly.'],
    choices: [
      { label: 'I want to talk', to: 'talk' },
      { label: 'I want a website', to: 'website' },
      { label: 'I want a web app', to: 'webapp' },
      { label: 'I want a mobile app', to: 'mobile' },
      { label: 'I want a portfolio', to: 'portfolio' },
      { label: 'Design samples', to: 'design-samples' },
      { label: 'Show pricing', to: 'pricing' }
    ]
  },
  website: {
    say: ['What kind of website do you want?'],
    choices: [
      { label: 'Personal website', to: 'personal' },
      { label: 'Business website', to: 'business' },
      { label: 'Landing page', to: 'landing' },
      { label: 'Business design samples', to: 'design-samples' },
      { label: 'Start over', to: 'welcome' }
    ]
  },
  personal: {
    say: [
      'A personal website is your own page: who you are, your work, and how to reach you. What should it include?',
      'These are sample images of different themes. They are not the finished site.'
    ],
    samples: sampleDesigns['personal'],
    choices: [
      { label: 'About and contact', to: 'personal-about' },
      { label: 'Add a blog', to: 'personal-blog' },
      { label: 'Add a photo gallery', to: 'personal-gallery' },
      { label: 'Add resume and projects', to: 'personal-resume' },
      { label: 'Other website types', to: 'website' }
    ]
  },
  'personal-about': quote(
    `About and contact. Home, a short about section, and a way to reach you. It works on a phone and a desktop. Starting from ${price.personalAbout}.`,
    'I want a personal website with about and contact.',
    'personal',
    'Other personal options'
  ),
  'personal-blog': quote(
    `A personal site with a blog: home, about, a list of posts, and contact. Starting from ${price.personalBlog}.`,
    'I want a personal website with a blog.',
    'personal',
    'Other personal options'
  ),
  'personal-gallery': quote(
    `A personal site with a photo gallery: home, about, a gallery, and contact. Starting from ${price.personalGallery}.`,
    'I want a personal website with a photo gallery.',
    'personal',
    'Other personal options'
  ),
  'personal-resume': quote(
    `A personal site with your work and a resume page people can open. Starting from ${price.personalResume}.`,
    'I want a personal website with a resume and projects.',
    'personal',
    'Other personal options'
  ),
  business: {
    say: [
      'What kind of business website?',
      'A sample of a company-site theme. The real pages are designed for the business.'
    ],
    samples: sampleDesigns['business'],
    choices: [
      { label: 'Company site, about 10 pages', to: 'business-pages' },
      { label: 'Site with an enquiry form', to: 'business-form' },
      { label: 'Other website types', to: 'website' }
    ]
  },
  'business-pages': quote(
    `A company website of about 10 pages, including home, about, services, work, and contact. Clear on a phone. Starting from ${price.business}.`,
    'I want a business website of about 10 pages.',
    'business',
    'Other business options'
  ),
  'business-form': quote(
    `A company website plus an enquiry form and a WhatsApp button. Starting from ${price.businessForm}.`,
    'I want a business website with an enquiry form.',
    'business',
    'Other business options'
  ),
  landing: {
    say: [
      'A landing page is one screen for one offer: headline, what you do, proof, and a way to get in touch.',
      'A sample of a landing-page theme.'
    ],
    samples: sampleDesigns['landing'],
    choices: [
      { label: 'Single landing page', to: 'landing-basic' },
      { label: 'Landing page with a lead form', to: 'landing-form' },
      { label: 'Other website types', to: 'website' }
    ]
  },
  'landing-basic': quote(
    `One landing page, responsive, with a contact button. Starting from ${price.landing}.`,
    'I want a single landing page.',
    'landing',
    'Other landing options'
  ),
  'landing-form': quote(
    `A landing page with a short lead form. Starting from ${price.landingForm}.`,
    'I want a landing page with a lead form.',
    'landing',
    'Other landing options'
  ),
  webapp: {
    say: [
      'A web app is a tool people use, not only a set of pages. What is closest to what you need?',
      'Two sample themes for a web app. The real screens follow the workflow.'
    ],
    samples: sampleDesigns['webapp'],
    choices: [
      { label: 'Dashboard', to: 'webapp-dashboard' },
      { label: 'Admin panel', to: 'webapp-admin' },
      { label: 'Custom tool', to: 'webapp-custom' },
      { label: 'Start over', to: 'welcome' }
    ]
  },
  'webapp-dashboard': quote(
    `A dashboard with summary cards, filters, and tables. Starting from ${price.webappDashboard}. The price moves with the number of screens.`,
    'I want a web app dashboard.',
    'webapp',
    'Other web app options'
  ),
  'webapp-admin': quote(
    `An admin panel with lists, forms, and filters. Starting from ${price.webappAdmin}.`,
    'I want an admin panel.',
    'webapp',
    'Other web app options'
  ),
  'webapp-custom': quote(
    `A custom tool depends on the job it has to do. Typical builds start from ${price.webappCustom}. I will send a range before any build starts.`,
    'I want a custom web app. Please share a range after I describe the workflow.',
    'webapp',
    'Other web app options'
  ),
  mobile: {
    say: ['A mobile app is the same workflow, built for a phone. Which do you need?'],
    choices: [
      { label: 'Android', to: 'mobile-android' },
      { label: 'iPhone', to: 'mobile-ios' },
      { label: 'Android and iPhone', to: 'mobile-both' },
      { label: 'Start over', to: 'welcome' }
    ]
  },
  'mobile-android': quote(
    `Android app screens, sized for a phone. Starting from ${price.mobileOne}. Store listing is confirmed with the quote.`,
    'I want an Android app.',
    'mobile',
    'Other mobile options'
  ),
  'mobile-ios': quote(
    `iPhone app screens, sized for a phone. Starting from ${price.mobileOne}. Store listing is confirmed with the quote.`,
    'I want an iPhone app.',
    'mobile',
    'Other mobile options'
  ),
  'mobile-both': quote(
    `One app flow for Android and iPhone. Starting from ${price.mobileBoth}. Store listing is confirmed with the quote.`,
    'I want an app for Android and iPhone.',
    'mobile',
    'Other mobile options'
  ),
  portfolio: {
    say: [
      'A portfolio shows selected work. What should visitors see?',
      'Two sample portfolio themes.'
    ],
    samples: sampleDesigns['portfolio'],
    choices: [
      { label: 'Personal portfolio', to: 'portfolio-basic' },
      { label: 'Case studies', to: 'portfolio-cases' },
      { label: 'Portfolio plus resume', to: 'portfolio-resume' },
      { label: 'Start over', to: 'welcome' }
    ]
  },
  'portfolio-basic': quote(
    `A personal portfolio: home, selected projects, and contact. Starting from ${price.portfolio}.`,
    'I want a personal portfolio.',
    'portfolio',
    'Other portfolio options'
  ),
  'portfolio-cases': quote(
    `A portfolio with short case studies: the problem, what you built, and the result. Starting from ${price.portfolioCases}.`,
    'I want a portfolio with case studies.',
    'portfolio',
    'Other portfolio options'
  ),
  'portfolio-resume': quote(
    `A portfolio with a resume page that can be opened and printed. Starting from ${price.portfolioResume}.`,
    'I want a portfolio with a resume page.',
    'portfolio',
    'Other portfolio options'
  ),
  pricing: {
    say: [
      'These are starting ranges in INR. The final price depends on pages, the content you already have, and how custom the design is.',
      `Website: personal from ${price.personalAbout}, business from ${price.business}, landing page from ${price.landing}.`,
      `Portfolio from ${price.portfolio}. Web app from ${price.webappDashboard}. Mobile app from ${price.mobileOne}.`,
      hostingNote,
      'Pick a type if you want the breakdown.'
    ],
    links: [
      {
        label: 'WhatsApp for a quote',
        href: wa('Hi Akanshu, I saw the starting prices and I want a quote for a project.'),
        external: true
      }
    ],
    choices: [
      { label: 'I want a website', to: 'website' },
      { label: 'I want a web app', to: 'webapp' },
      { label: 'I want a mobile app', to: 'mobile' },
      { label: 'I want a portfolio', to: 'portfolio' },
      { label: 'Start over', to: 'welcome' }
    ]
  }
};

const GALLERY_PAGE = 8;

type Gallery = {
  id: string;
  label: string;
  count: number;
  folder?: string;
  sources?: { folder: string; count: number }[];
};

const galleries: Gallery[] = [
  { id: 'restaurant', label: 'Restaurant', folder: 'restaurant', count: 40 },
  { id: 'salon', label: 'Beauty salon', folder: 'salon', count: 10 },
  { id: 'parlour', label: "Men's parlour", folder: 'parlour', count: 10 },
  { id: 'bakery', label: 'Bakery', folder: 'bakery', count: 10 },
  { id: 'dentist', label: 'Dentist', folder: 'dentist', count: 20 },
  { id: 'hospital', label: 'Doctor and hospital', folder: 'hospital', count: 10 },
  { id: 'bridal', label: 'Bridal and wedding wear', folder: 'bridal', count: 10 },
  { id: 'jewelry', label: 'Jewelry', folder: 'jewelry', count: 10 },
  { id: 'toys', label: "Children's toy shop", folder: 'toys', count: 3 },
  { id: 'shoes', label: 'Shoes and slippers', folder: 'shoes', count: 3 },
  { id: 'sweets', label: 'Sweet shop', folder: 'sweets', count: 3 },
  { id: 'carcare', label: 'Car wash, denting and servicing', folder: 'carcare', count: 3 },
  { id: 'realestate', label: 'Real estate', folder: 'realestate', count: 6 },
  { id: 'pathlab', label: 'Pathology lab', folder: 'pathlab', count: 3 },
  { id: 'furniture', label: 'Furniture showroom', folder: 'furniture', count: 6 },
  { id: 'mobileshop', label: 'Mobile shop', folder: 'mobileshop', count: 3 },
  { id: 'books', label: 'Book shop', folder: 'books', count: 3 },
  { id: 'jhoomer', label: 'Jhoomer shop', folder: 'jhoomer', count: 3 },
  { id: 'bus', label: 'Bus booking', folder: 'bus', count: 3 },
  { id: 'hotel', label: 'Hotel booking', folder: 'hotel', count: 3 },
  { id: 'travel', label: 'Travel agency', folder: 'travel', count: 3 },
  { id: 'astrology', label: 'Astrology', folder: 'astrology', count: 3 },
  { id: 'medicine', label: 'Healthcare', folder: 'medicine', count: 3 },
  {
    id: 'education',
    label: 'Education',
    count: 6,
    sources: [
      { folder: 'playschool', count: 3 },
      { folder: 'school', count: 3 }
    ]
  },
  { id: 'college', label: 'College', folder: 'college', count: 3 },
  { id: 'news', label: 'News portal', folder: 'news', count: 3 }
];

function galleryFamily(stepId: string): string {
  if (!stepId.startsWith('gallery-')) {
    return '';
  }
  return stepId.slice(0, stepId.lastIndexOf('-'));
}

function addGalleries(target: Record<string, ChatStep>): void {
  target['design-samples'] = {
    say: ['Pick a business. These are sample website images in different themes. They are not the finished site.'],
    choices: [
      ...galleries.map((gallery) => ({
        label: `${gallery.label} (${gallery.count})`,
        to: `gallery-${gallery.id}-0`
      })),
      { label: 'Start over', to: 'welcome' }
    ]
  };

  for (const gallery of galleries) {
    const all: ChatSample[] = [];
    const sources = gallery.sources ?? (gallery.folder ? [{ folder: gallery.folder, count: gallery.count }] : []);
    for (const source of sources) {
      for (let index = 0; index < source.count; index++) {
        const file = String(index + 1).padStart(2, '0');
        const number = String(all.length + 1).padStart(2, '0');
        all.push({
          src: `chat-samples/${source.folder}/${source.folder}-${file}.jpg`,
          alt: `Sample ${gallery.label} website design ${number}`,
          caption: `${gallery.label} ${all.length + 1}`
        });
      }
    }
    const pages = Math.ceil(all.length / GALLERY_PAGE);
    for (let page = 0; page < pages; page++) {
      const start = page * GALLERY_PAGE;
      const end = Math.min(start + GALLERY_PAGE, all.length);
      const samples = all.slice(start, end);
      const choices: ChatChoice[] = [];
      if (page > 0) {
        choices.push({ label: 'Previous designs', to: `gallery-${gallery.id}-${page - 1}` });
      }
      if (page < pages - 1) {
        choices.push({ label: 'More designs', to: `gallery-${gallery.id}-${page + 1}` });
      }
      choices.push({ label: 'Other businesses', to: 'design-samples' }, { label: 'Start over', to: 'welcome' });
      target[`gallery-${gallery.id}-${page}`] = {
        say: [`${gallery.label} samples ${start + 1}–${end} of ${all.length}. Click an image to open it.`],
        samples,
        choices
      };
    }
  }
}

addGalleries(steps);

@Component({
  selector: 'app-chat',
  templateUrl: './chat.html',
  styleUrl: './chat.css'
})
export class ChatWidget implements OnDestroy {
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly launcher = viewChild<ElementRef<HTMLButtonElement>>('launcher');
  private readonly options = viewChild<ElementRef<HTMLElement>>('options');
  private focusTimer = 0;
  private stepId = 'welcome';

  open = false;
  expanded = false;
  messages: ChatMessage[] = [];
  choices: ChatChoice[] = [];
  links: ChatLink[] = [];
  activeSample: ChatSample | null = null;

  constructor() {
    this.show('welcome');
  }

  ngOnDestroy(): void {
    clearTimeout(this.focusTimer);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.activeSample) {
      this.activeSample = null;
      return;
    }
    if (!this.open) {
      return;
    }
    this.close();
  }

  toggle(): void {
    if (this.open) {
      this.close();
      return;
    }
    this.open = true;
    this.focusTimer = window.setTimeout(() => {
      this.panel()?.nativeElement.focus();
      this.scrollLog();
    });
  }

  close(): void {
    this.open = false;
    this.launcher()?.nativeElement.focus();
  }

  toggleExpand(): void {
    this.expanded = !this.expanded;
  }

  openSample(sample: ChatSample): void {
    this.activeSample = sample;
  }

  closeSample(): void {
    this.activeSample = null;
  }

  pick(choice: ChatChoice): void {
    const paging = galleryFamily(this.stepId) !== '' && galleryFamily(this.stepId) === galleryFamily(choice.to);
    if (choice.to === 'welcome') {
      this.messages = [];
      this.show('welcome');
    } else if (paging) {
      this.messages = [{ role: 'user', text: choice.label }];
      this.show(choice.to);
    } else {
      this.messages = [...this.messages, { role: 'user', text: choice.label }];
      this.show(choice.to);
    }
    this.focusTimer = window.setTimeout(() => {
      this.scrollLog();
      this.options()?.nativeElement.focus();
    });
  }

  private show(id: string): void {
    this.stepId = id;
    const step = steps[id];
    const added = step.say.map((text, index) => ({
      role: 'bot' as const,
      text,
      samples: index === step.say.length - 1 ? step.samples : undefined
    }));
    this.messages = [...this.messages, ...added];
    this.choices = step.choices ?? [];
    this.links = step.links ?? [];
  }

  private scrollLog(): void {
    const log = this.log()?.nativeElement;
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }
}
