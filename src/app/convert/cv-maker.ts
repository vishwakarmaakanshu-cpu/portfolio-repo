import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, ElementRef, inject, signal } from '@angular/core';

const DRAFT_KEY = 'ak-cv-draft';

type ThemeId =
  | 'classic' | 'modern' | 'sidebar' | 'compact' | 'editorial' | 'studio'
  | 'amber' | 'arch' | 'frame'
  | 'slate' | 'numbered' | 'portrait' | 'panel' | 'navybar' | 'cards' | 'boxed'
  | 'brownhead' | 'creamport' | 'beigedots' | 'monocols' | 'photoright'
  | 'inkrail' | 'tealrule' | 'cocoarail' | 'maroondates' | 'yellowspine'
  | 'bluerail' | 'splitdates' | 'coursecol' | 'bannerphoto' | 'greenhead'
  | 'tallport' | 'rightrail' | 'cleancol' | 'bluecol' | 'projectsplit'
  | 'keyskills' | 'navyrail' | 'plaincol' | 'bigname' | 'bluecorner';
type ColorId = 'ink' | 'navy' | 'gold' | 'forest' | 'wine' | 'teal' | 'sage';
type PhotoSide = 'none' | 'left' | 'right';
type PageSize = 'a4' | 'letter';
type Density = 'regular' | 'tight';
type Step = 'pick' | 'edit';

type Profile = {
  name: string;
  role: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  linkedin: string;
  portfolio: string;
  github: string;
  summary: string;
  objective: string;
};

type Job = {
  id: number;
  role: string;
  company: string;
  employment: string;
  location: string;
  dates: string;
  detail: string;
  achievements: string;
  technologies: string;
};
type School = { id: number; school: string; credential: string; field: string; dates: string; grade: string };
type Project = { id: number; name: string; detail: string; role: string; technologies: string; url: string; repo: string };
type Certificate = { id: number; name: string; issuer: string; date: string; credential: string; url: string };
type Language = { id: number; name: string; level: string };
type Award = { id: number; name: string; organization: string; date: string };
type Achievement = { id: number; title: string; detail: string };
type Internship = { id: number; company: string; role: string; dates: string; detail: string };
type Volunteer = { id: number; organization: string; role: string; dates: string };
type Publication = { id: number; title: string; publisher: string; date: string; url: string };
type Course = { id: number; name: string; platform: string; date: string };
type Membership = { id: number; organization: string; kind: string };
type Reference = { id: number; name: string; role: string; contact: string };
type SkillGroups = { technical: string; soft: string; languages: string; frameworks: string; tools: string };
type ExtraKey = 'languages' | 'awards' | 'achievements' | 'internships' | 'volunteering' | 'publications' | 'courses' | 'memberships' | 'interests' | 'references';

const EMPTY_PROFILE: Profile = {
  name: '', role: '', email: '', phone: '', city: '', country: '', linkedin: '', portfolio: '', github: '', summary: '', objective: ''
};
const EMPTY_SKILLS: SkillGroups = { technical: '', soft: '', languages: '', frameworks: '', tools: '' };

const WORDS: Record<string, string> = {
  teh: 'the',
  recieve: 'receive',
  recieved: 'received',
  seperate: 'separate',
  occured: 'occurred',
  occurence: 'occurrence',
  definately: 'definitely',
  managment: 'management',
  responsable: 'responsible',
  responsability: 'responsibility',
  experiance: 'experience',
  enviroment: 'environment',
  acheive: 'achieve',
  acheived: 'achieved',
  wich: 'which',
  wokring: 'working',
  developement: 'development',
  profesional: 'professional',
  commited: 'committed',
  comunication: 'communication',
  langauge: 'language',
  langauges: 'languages',
  sucess: 'success',
  sucessful: 'successful',
  gaurantee: 'guarantee',
  maintainance: 'maintenance',
  availble: 'available',
  independant: 'independent',
  knowlege: 'knowledge',
  publically: 'publicly',
  tommorow: 'tomorrow',
  untill: 'until',
  becuase: 'because',
  adress: 'address',
  accomodate: 'accommodate',
  occassion: 'occasion',
  refered: 'referred',
  prefered: 'preferred',
  transfered: 'transferred',
  begining: 'beginning',
  writting: 'writing',
  responsibilites: 'responsibilities',
  collabarate: 'collaborate',
  collabrate: 'collaborate',
  colaborated: 'collaborated',
  intergrate: 'integrate',
  intergrated: 'integrated',
  implemeted: 'implemented',
  implmented: 'implemented',
  architechture: 'architecture',
  databse: 'database',
  fronend: 'frontend',
  backened: 'backend',
  responisve: 'responsive',
  responsiv: 'responsive',
  usefull: 'useful',
  useable: 'usable',
  performence: 'performance',
  calender: 'calendar',
  attendence: 'attendance',
  liason: 'liaison',
  liase: 'liaise',
  supercede: 'supersede',
  concensus: 'consensus',
  grammer: 'grammar',
  sentance: 'sentence',
  sentances: 'sentences',
  alot: 'a lot',
  aswell: 'as well',
  eachother: 'each other',
  "i'm": "I'm"
};

type SheetView = {
  live: boolean;
  theme: ThemeId;
  accent: string;
  soft: string;
  mark: string;
  profile: Profile;
  jobs: Job[];
  schools: School[];
  skills: string[];
  groups: { label: string; items: string[] }[];
  projects: Project[];
  certificates: Certificate[];
  languages: Language[];
  awards: Award[];
  achievements: Achievement[];
  internships: Internship[];
  volunteering: Volunteer[];
  publications: Publication[];
  courses: Course[];
  memberships: Membership[];
  interests: string;
  references: Reference[];
  photo: string;
  photoSide: PhotoSide;
  page: PageSize;
  density: Density;
  placeholder: boolean;
};

const SAMPLE_PHOTO =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#e7ddd2"/><circle cx="40" cy="32" r="14" fill="#6d6258"/><ellipse cx="40" cy="70" rx="24" ry="18" fill="#6d6258"/></svg>'
  );

const SAMPLE_PROFILE: Profile = {
  name: 'Sample Person',
  role: 'Software Engineer',
  email: 'sample@email.com',
  phone: '+91 90000 00000',
  city: 'Hyderabad',
  country: 'India',
  linkedin: 'linkedin.com/in/sample',
  portfolio: 'sample.dev',
  github: 'github.com/sample',
  summary: 'Software engineer who builds clear, responsive interfaces and reusable components.',
  objective: 'Looking for a product team that cares about the interface.'
};

const SAMPLE_JOBS: Job[] = [
  {
    id: 1,
    role: 'Software Engineer',
    company: 'Northwind',
    employment: 'Full time',
    location: 'Hyderabad',
    dates: '2022 — Present',
    detail: 'Built reusable screens for the product.',
    achievements: 'Cut repeated layout work across three products.',
    technologies: 'Angular, TypeScript'
  },
  {
    id: 2,
    role: 'UI Developer',
    company: 'Harbor Studio',
    employment: 'Full time',
    location: 'Hyderabad',
    dates: '2019 — 2022',
    detail: 'Shipped responsive pages and shared components.',
    achievements: '',
    technologies: 'HTML, CSS'
  }
];

const SAMPLE_SCHOOLS: School[] = [
  { id: 1, school: 'State University', credential: 'B.Tech', field: 'Computer Science', dates: '2014 — 2018', grade: '8.2 CGPA' },
  { id: 2, school: 'City College', credential: 'Diploma', field: 'Electronics', dates: '2012 — 2014', grade: '' }
];

const SAMPLE_PROJECTS: Project[] = [
  { id: 1, name: 'Live views', detail: 'A workspace for camera status and reports.', role: 'UI engineer', technologies: 'Angular', url: 'example.com', repo: 'github.com/sample/views' }
];

const THEME_CATALOG: { id: ThemeId; name: string }[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'modern', name: 'Modern' },
  { id: 'sidebar', name: 'Sidebar' },
  { id: 'compact', name: 'Compact' },
  { id: 'editorial', name: 'Editorial' },
  { id: 'studio', name: 'Studio' },
  { id: 'amber', name: 'Amber rail' },
  { id: 'arch', name: 'Arch' },
  { id: 'frame', name: 'Split frame' },
  { id: 'slate', name: 'Slate' },
  { id: 'numbered', name: 'Numbered' },
  { id: 'portrait', name: 'Portrait' },
  { id: 'panel', name: 'Panel' },
  { id: 'navybar', name: 'Navy bar' },
  { id: 'cards', name: 'Cards' },
  { id: 'boxed', name: 'Boxed' },
  { id: 'brownhead', name: 'Brown header' },
  { id: 'creamport', name: 'Cream portrait' },
  { id: 'beigedots', name: 'Beige dots' },
  { id: 'monocols', name: 'Mono columns' },
  { id: 'photoright', name: 'Photo right' },
  { id: 'inkrail', name: 'Ink rail' },
  { id: 'tealrule', name: 'Teal rule' },
  { id: 'cocoarail', name: 'Cocoa rail' },
  { id: 'maroondates', name: 'Maroon dates' },
  { id: 'yellowspine', name: 'Yellow spine' },
  { id: 'bluerail', name: 'Blue rail' },
  { id: 'splitdates', name: 'Split dates' },
  { id: 'coursecol', name: 'Course column' },
  { id: 'bannerphoto', name: 'Banner photo' },
  { id: 'greenhead', name: 'Green header' },
  { id: 'tallport', name: 'Tall portrait' },
  { id: 'rightrail', name: 'Right rail' },
  { id: 'cleancol', name: 'Clean column' },
  { id: 'bluecol', name: 'Blue column' },
  { id: 'projectsplit', name: 'Project split' },
  { id: 'keyskills', name: 'Key skills' },
  { id: 'navyrail', name: 'Navy rail' },
  { id: 'plaincol', name: 'Plain column' },
  { id: 'bigname', name: 'Big name' },
  { id: 'bluecorner', name: 'Blue corner' }
];

const THEME_PHOTO: Partial<Record<ThemeId, PhotoSide>> = {
  brownhead: 'right',
  creamport: 'left',
  beigedots: 'left',
  monocols: 'none',
  photoright: 'right',
  inkrail: 'left',
  tealrule: 'left',
  cocoarail: 'left',
  maroondates: 'left',
  yellowspine: 'left',
  bluerail: 'left',
  splitdates: 'left',
  coursecol: 'left',
  bannerphoto: 'right',
  greenhead: 'left',
  tallport: 'left',
  rightrail: 'left',
  cleancol: 'none',
  bluecol: 'left',
  projectsplit: 'left',
  keyskills: 'left',
  navyrail: 'left',
  plaincol: 'none',
  bigname: 'left',
  bluecorner: 'left'
};

@Component({
  selector: 'app-cv-maker',
  imports: [NgTemplateOutlet],
  templateUrl: './cv-maker.html',
  styleUrl: './cv-maker.css'
})
export class CvMaker {
  readonly themes = THEME_CATALOG;

  readonly employmentTypes = ['Full time', 'Part time', 'Contract', 'Freelance', 'Internship', 'Temporary', 'Self-employed'];

  readonly extras: { id: ExtraKey; name: string }[] = [
    { id: 'languages', name: 'Languages' },
    { id: 'awards', name: 'Awards' },
    { id: 'achievements', name: 'Achievements' },
    { id: 'internships', name: 'Internships' },
    { id: 'volunteering', name: 'Volunteer' },
    { id: 'publications', name: 'Publications' },
    { id: 'courses', name: 'Courses' },
    { id: 'memberships', name: 'Memberships' },
    { id: 'interests', name: 'Interests' },
    { id: 'references', name: 'References' }
  ];

  readonly palette: { id: ColorId; name: string; accent: string; soft: string; mark: string }[] = [
    { id: 'ink', name: 'Ink', accent: '#1c1916', soft: '#8a5a10', mark: '#e8a33a' },
    { id: 'navy', name: 'Navy', accent: '#1b3a4b', soft: '#1b3a4b', mark: '#d5e6ef' },
    { id: 'gold', name: 'Gold', accent: '#6e4b12', soft: '#8a5a10', mark: '#f3d7a1' },
    { id: 'forest', name: 'Forest', accent: '#1c4534', soft: '#1c4534', mark: '#d7eee4' },
    { id: 'wine', name: 'Wine', accent: '#6b2434', soft: '#6b2434', mark: '#f3d5dc' },
    { id: 'teal', name: 'Teal', accent: '#0e4f4f', soft: '#0e4f4f', mark: '#d3eeee' },
    { id: 'sage', name: 'Sage', accent: '#6d8f8b', soft: '#4e6e6a', mark: '#d7e8e4' }
  ];

  readonly summaryIdeas = [
    'Software engineer with hands-on experience building responsive web applications.',
    'UI developer who turns product screens into clear, reusable interfaces.',
    'Focused on Angular, TypeScript, and interfaces that stay easy to use.'
  ];

  readonly bulletIdeas = [
    'Built reusable components and kept them consistent across the product.',
    'Integrated REST APIs and checked the screens on desktop and mobile.',
    'Worked with design so the built interface matched the intended flow.',
    'Reduced repeated layout work by sharing one component across several pages.'
  ];

  readonly skillIdeas = [
    'Angular, TypeScript, JavaScript, HTML, CSS',
    'REST APIs, Git, Responsive UI',
    'Figma, Wireframes, Visual design'
  ];

  readonly profile = signal<Profile>({ ...EMPTY_PROFILE });
  readonly jobs = signal<Job[]>([blankJob(1)]);
  readonly schools = signal<School[]>([blankSchool(1)]);
  readonly skillGroups = signal<SkillGroups>({ ...EMPTY_SKILLS });
  readonly projects = signal<Project[]>([]);
  readonly certificates = signal<Certificate[]>([]);
  readonly languages = signal<Language[]>([]);
  readonly awards = signal<Award[]>([]);
  readonly achievements = signal<Achievement[]>([]);
  readonly internships = signal<Internship[]>([]);
  readonly volunteering = signal<Volunteer[]>([]);
  readonly publications = signal<Publication[]>([]);
  readonly courses = signal<Course[]>([]);
  readonly memberships = signal<Membership[]>([]);
  readonly interests = signal('');
  readonly references = signal<Reference[]>([]);
  readonly opened = signal<ExtraKey[]>([]);
  readonly theme = signal<ThemeId>('classic');
  readonly color = signal<ColorId>('ink');
  readonly photo = signal('');
  readonly photoSide = signal<PhotoSide>('none');
  readonly page = signal<PageSize>('a4');
  readonly density = signal<Density>('regular');
  readonly step = signal<Step>('pick');
  readonly note = signal('');
  readonly confirmClear = signal(false);
  readonly liveView = computed(() => {
    const photoSide = this.sheetPhotoSide(this.theme(), this.photoSide());
    return this.makeView({
      live: true,
      theme: this.theme(),
      profile: this.profile(),
      jobs: this.filledJobs(),
      schools: this.filledSchools(),
      skills: this.skillList(),
      groups: this.skillGroupsOf(this.skillGroups()),
      projects: this.filledProjects(),
      certificates: this.filledCertificates(),
      languages: this.filledLanguages(),
      awards: this.filledAwards(),
      achievements: this.filledAchievements(),
      internships: this.filledInternships(),
      volunteering: this.filledVolunteering(),
      publications: this.filledPublications(),
      courses: this.filledCourses(),
      memberships: this.filledMemberships(),
      interests: this.interests().trim(),
      references: this.filledReferences(),
      photo: photoSide === 'none' ? '' : this.photo(),
      photoSide,
      page: this.page(),
      density: this.density(),
      placeholder: true
    });
  });

  private nextId = 2;
  private readonly host = inject(ElementRef<HTMLElement>);

  constructor() {
    const draft = readDraft();
    if (!draft) return;
    this.profile.set({ ...EMPTY_PROFILE, ...draft.profile });
    this.jobs.set(draft.jobs.length ? draft.jobs.map((job) => {
      const next = { ...blankJob(job.id), ...job };
      if (!next.employment || next.employment === 'Full-time') next.employment = 'Full time';
      return next;
    }) : [blankJob(1)]);
    this.schools.set(draft.schools.length ? draft.schools.map((school) => ({ ...blankSchool(school.id), ...school })) : [blankSchool(1)]);
    this.skillGroups.set({ ...EMPTY_SKILLS, ...draft.skillGroups });
    this.projects.set(draft.projects);
    this.certificates.set(draft.certificates);
    this.languages.set(draft.languages);
    this.awards.set(draft.awards);
    this.achievements.set(draft.achievements);
    this.internships.set(draft.internships);
    this.volunteering.set(draft.volunteering);
    this.publications.set(draft.publications);
    this.courses.set(draft.courses);
    this.memberships.set(draft.memberships);
    this.interests.set(draft.interests);
    this.references.set(draft.references);
    this.opened.set(draft.opened);
    this.theme.set(draft.theme);
    this.color.set(draft.color);
    this.photo.set(draft.photo);
    this.photoSide.set(draft.photoSide);
    this.page.set(draft.page);
    this.density.set(draft.density);
    this.step.set(draft.started ? 'edit' : 'pick');
    const ids = [
      ...draft.jobs, ...draft.schools, ...draft.projects, ...draft.certificates, ...draft.languages,
      ...draft.awards, ...draft.achievements, ...draft.internships, ...draft.volunteering,
      ...draft.publications, ...draft.courses, ...draft.memberships, ...draft.references
    ].map((item) => item.id);
    this.nextId = Math.max(2, ...ids) + 1;
  }

  sampleView(theme: ThemeId): SheetView {
    const view = this.makeView({
      live: false,
      theme,
      profile: SAMPLE_PROFILE,
      jobs: SAMPLE_JOBS,
      schools: SAMPLE_SCHOOLS,
      skills: ['Angular', 'TypeScript', 'UI', 'REST APIs'],
      groups: [
        { label: 'Technical', items: ['Angular', 'TypeScript'] },
        { label: 'Tools', items: ['Git', 'Figma'] }
      ],
      projects: SAMPLE_PROJECTS,
      certificates: [{ id: 1, name: 'Angular certificate', issuer: 'Example Institute', date: '2023', credential: 'CV-204', url: '' }],
      languages: [{ id: 1, name: 'English', level: 'Professional' }, { id: 2, name: 'Hindi', level: 'Native' }],
      awards: [{ id: 1, name: 'Team award', organization: 'Northwind', date: '2024' }],
      achievements: [],
      internships: [],
      volunteering: [],
      publications: [],
      courses: [{ id: 1, name: 'Interface systems', platform: 'Example', date: '2021' }],
      memberships: [],
      interests: 'Photography, UI exploration',
      references: [{ id: 1, name: 'R. Mehta', role: 'Engineering manager', contact: 'r.mehta@example.com' }],
      photo: SAMPLE_PHOTO,
      photoSide: 'left',
      page: 'a4',
      density: 'regular',
      placeholder: false
    });
    const suggested: Partial<Record<ThemeId, ColorId>> = {
      amber: 'ink', arch: 'sage', frame: 'ink', slate: 'ink', numbered: 'navy', portrait: 'ink', panel: 'navy', navybar: 'navy', cards: 'ink', boxed: 'navy'
    };
    const color = this.palette.find((item) => item.id === suggested[theme]);
    if (color) {
      view.accent = color.accent;
      view.soft = color.soft;
      view.mark = color.mark;
    }
    const fixed = THEME_PHOTO[theme];
    if (fixed) {
      view.photoSide = fixed;
      view.photo = '';
      view.placeholder = fixed !== 'none';
    }
    return view;
  }

  themeHasPhoto(id: ThemeId): boolean {
    const side = THEME_PHOTO[id];
    return side === 'left' || side === 'right';
  }

  themeLocksColor(id: ThemeId): boolean {
    return Object.prototype.hasOwnProperty.call(THEME_PHOTO, id);
  }

  contactLine(profile: Profile): string {
    const place = [profile.city, profile.country].filter((part) => part.trim()).join(', ');
    return [place, profile.phone, profile.email, profile.linkedin, profile.portfolio, profile.github].map((part) => part.trim()).filter(Boolean).join('  ·  ');
  }

  contactParts(profile: Profile): { label: string; value: string }[] {
    const place = [profile.city, profile.country].filter((part) => part.trim()).join(', ');
    return [
      { label: 'Phone', value: profile.phone.trim() },
      { label: 'Email', value: profile.email.trim() },
      { label: 'Location', value: place },
      { label: 'LinkedIn', value: profile.linkedin.trim() },
      { label: 'Portfolio', value: profile.portfolio.trim() },
      { label: 'GitHub', value: profile.github.trim() }
    ].filter((part) => part.value);
  }

  barWidth(index: number): number {
    return [88, 74, 66, 58, 52, 46][index] ?? 44;
  }

  skillList(): string[] {
    return this.skillGroupsOf(this.skillGroups()).flatMap((group) => group.items);
  }

  skillGroupsOf(groups: SkillGroups): { label: string; items: string[] }[] {
    const labels: { key: keyof SkillGroups; label: string }[] = [
      { key: 'technical', label: 'Technical' },
      { key: 'soft', label: 'Soft skills' },
      { key: 'languages', label: 'Programming' },
      { key: 'frameworks', label: 'Frameworks' },
      { key: 'tools', label: 'Tools' }
    ];
    return labels
      .map((item) => ({ label: item.label, items: groups[item.key].split(',').map((skill) => skill.trim()).filter(Boolean) }))
      .filter((group) => group.items.length);
  }

  filledJobs(): Job[] {
    return this.jobs().filter((job) => job.role || job.company || job.dates || job.detail.trim() || job.achievements.trim() || job.technologies.trim());
  }

  filledSchools(): School[] {
    return this.schools().filter((school) => school.school || school.credential || school.dates || school.field || school.grade);
  }

  filledProjects(): Project[] { return this.projects().filter((item) => item.name || item.detail || item.url || item.repo); }
  filledCertificates(): Certificate[] { return this.certificates().filter((item) => item.name || item.issuer); }
  filledLanguages(): Language[] { return this.languages().filter((item) => item.name); }
  filledAwards(): Award[] { return this.awards().filter((item) => item.name); }
  filledAchievements(): Achievement[] { return this.achievements().filter((item) => item.title || item.detail); }
  filledInternships(): Internship[] { return this.internships().filter((item) => item.company || item.role || item.detail); }
  filledVolunteering(): Volunteer[] { return this.volunteering().filter((item) => item.organization || item.role); }
  filledPublications(): Publication[] { return this.publications().filter((item) => item.title); }
  filledCourses(): Course[] { return this.courses().filter((item) => item.name); }
  filledMemberships(): Membership[] { return this.memberships().filter((item) => item.organization); }
  filledReferences(): Reference[] { return this.references().filter((item) => item.name || item.contact); }

  extraHasContent(id: ExtraKey): boolean {
    if (id === 'interests') return Boolean(this.interests().trim());
    if (id === 'languages') return this.filledLanguages().length > 0;
    if (id === 'awards') return this.filledAwards().length > 0;
    if (id === 'achievements') return this.filledAchievements().length > 0;
    if (id === 'internships') return this.filledInternships().length > 0;
    if (id === 'volunteering') return this.filledVolunteering().length > 0;
    if (id === 'publications') return this.filledPublications().length > 0;
    if (id === 'courses') return this.filledCourses().length > 0;
    if (id === 'memberships') return this.filledMemberships().length > 0;
    return this.filledReferences().length > 0;
  }

  showExtra(id: ExtraKey): boolean {
    return this.opened().includes(id) || this.extraHasContent(id);
  }

  openExtra(id: ExtraKey): void {
    if (!this.opened().includes(id)) this.opened.update((items) => [...items, id]);
    if (id === 'languages' && !this.languages().length) this.languages.set([blankLanguage(this.nextId++)]);
    if (id === 'awards' && !this.awards().length) this.awards.set([blankAward(this.nextId++)]);
    if (id === 'achievements' && !this.achievements().length) this.achievements.set([blankAchievement(this.nextId++)]);
    if (id === 'internships' && !this.internships().length) this.internships.set([blankInternship(this.nextId++)]);
    if (id === 'volunteering' && !this.volunteering().length) this.volunteering.set([blankVolunteer(this.nextId++)]);
    if (id === 'publications' && !this.publications().length) this.publications.set([blankPublication(this.nextId++)]);
    if (id === 'courses' && !this.courses().length) this.courses.set([blankCourse(this.nextId++)]);
    if (id === 'memberships' && !this.memberships().length) this.memberships.set([blankMembership(this.nextId++)]);
    if (id === 'references' && !this.references().length) this.references.set([blankReference(this.nextId++)]);
    this.touch();
  }

  blocks(view: SheetView): { title: string; items: { id: number; title: string; meta: string; sub: string; lines: string[] }[] }[] {
    const join = (...parts: string[]) => parts.map((part) => part.trim()).filter(Boolean).join(' · ');
    const sections = [
      {
        title: 'Projects',
        items: view.projects.map((item) => ({
          id: item.id, title: item.name, meta: item.role, sub: join(item.technologies, item.url, item.repo), lines: this.lines(item.detail)
        }))
      },
      {
        title: 'Certifications',
        items: view.certificates.map((item) => ({
          id: item.id, title: item.name, meta: item.date, sub: join(item.issuer, item.credential), lines: item.url ? [item.url] : []
        }))
      },
      {
        title: 'Languages',
        items: view.languages.map((item) => ({ id: item.id, title: item.name, meta: item.level, sub: '', lines: [] }))
      },
      {
        title: 'Awards',
        items: view.awards.map((item) => ({ id: item.id, title: item.name, meta: item.date, sub: item.organization, lines: [] }))
      },
      {
        title: 'Achievements',
        items: view.achievements.map((item) => ({ id: item.id, title: item.title, meta: '', sub: '', lines: this.lines(item.detail) }))
      },
      {
        title: 'Internships',
        items: view.internships.map((item) => ({ id: item.id, title: item.role || item.company, meta: item.dates, sub: item.role ? item.company : '', lines: this.lines(item.detail) }))
      },
      {
        title: 'Volunteer',
        items: view.volunteering.map((item) => ({ id: item.id, title: item.role || item.organization, meta: item.dates, sub: item.role ? item.organization : '', lines: [] }))
      },
      {
        title: 'Publications',
        items: view.publications.map((item) => ({ id: item.id, title: item.title, meta: item.date, sub: item.publisher, lines: item.url ? [item.url] : [] }))
      },
      {
        title: 'Courses',
        items: view.courses.map((item) => ({ id: item.id, title: item.name, meta: item.date, sub: item.platform, lines: [] }))
      },
      {
        title: 'Memberships',
        items: view.memberships.map((item) => ({ id: item.id, title: item.organization, meta: item.kind, sub: '', lines: [] }))
      },
      {
        title: 'References',
        items: view.references.map((item) => ({ id: item.id, title: item.name, meta: '', sub: join(item.role, item.contact), lines: [] }))
      }
    ];
    if (view.interests.trim()) {
      sections.push({ title: 'Interests', items: [{ id: 1, title: view.interests, meta: '', sub: '', lines: [] }] });
    }
    return sections.filter((section) => section.items.length);
  }

  lines(detail: string): string[] {
    return detail.split(/\n+/).map((line) => line.replace(/^[-•]\s*/, '').trim()).filter(Boolean);
  }

  onProfile(key: keyof Profile, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.profile.update((profile) => ({ ...profile, [key]: value }));
    this.touch();
  }

  onSkill(key: keyof SkillGroups, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.skillGroups.update((groups) => ({ ...groups, [key]: value }));
    this.touch();
  }

  onInterests(event: Event): void {
    this.interests.set((event.target as HTMLInputElement).value);
    this.touch();
  }

  onJob(id: number, key: keyof Job, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.jobs.update((jobs) => jobs.map((job) => (job.id === id ? { ...job, [key]: value } : job)));
    this.touch();
  }

  onSchool(id: number, key: keyof School, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.schools.update((schools) => schools.map((school) => (school.id === id ? { ...school, [key]: value } : school)));
    this.touch();
  }

  addJob(): void {
    const id = this.nextId++;
    this.jobs.update((jobs) => [...jobs, blankJob(id)]);
    this.touch();
  }

  removeJob(id: number): void {
    this.jobs.update((jobs) => (jobs.length === 1 ? [blankJob(id)] : jobs.filter((job) => job.id !== id)));
    this.touch();
  }

  addSchool(): void {
    const id = this.nextId++;
    this.schools.update((schools) => [...schools, blankSchool(id)]);
    this.touch();
  }

  removeSchool(id: number): void {
    this.schools.update((schools) => (schools.length === 1 ? [blankSchool(id)] : schools.filter((school) => school.id !== id)));
    this.touch();
  }

  addProject(): void { this.projects.update((rows) => [...rows, blankProject(this.nextId++)]); this.touch(); }
  removeProject(id: number): void { this.projects.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onProject(id: number, key: keyof Project, event: Event): void { this.patch(this.projects, id, key, event); }
  addCertificate(): void { this.certificates.update((rows) => [...rows, blankCertificate(this.nextId++)]); this.touch(); }
  removeCertificate(id: number): void { this.certificates.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onCertificate(id: number, key: keyof Certificate, event: Event): void { this.patch(this.certificates, id, key, event); }
  addLanguage(): void { this.languages.update((rows) => [...rows, blankLanguage(this.nextId++)]); this.touch(); }
  removeLanguage(id: number): void { this.languages.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onLanguage(id: number, key: keyof Language, event: Event): void { this.patch(this.languages, id, key, event); }
  addAward(): void { this.awards.update((rows) => [...rows, blankAward(this.nextId++)]); this.touch(); }
  removeAward(id: number): void { this.awards.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onAward(id: number, key: keyof Award, event: Event): void { this.patch(this.awards, id, key, event); }
  addAchievement(): void { this.achievements.update((rows) => [...rows, blankAchievement(this.nextId++)]); this.touch(); }
  removeAchievement(id: number): void { this.achievements.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onAchievement(id: number, key: keyof Achievement, event: Event): void { this.patch(this.achievements, id, key, event); }
  addInternship(): void { this.internships.update((rows) => [...rows, blankInternship(this.nextId++)]); this.touch(); }
  removeInternship(id: number): void { this.internships.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onInternship(id: number, key: keyof Internship, event: Event): void { this.patch(this.internships, id, key, event); }
  addVolunteer(): void { this.volunteering.update((rows) => [...rows, blankVolunteer(this.nextId++)]); this.touch(); }
  removeVolunteer(id: number): void { this.volunteering.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onVolunteer(id: number, key: keyof Volunteer, event: Event): void { this.patch(this.volunteering, id, key, event); }
  addPublication(): void { this.publications.update((rows) => [...rows, blankPublication(this.nextId++)]); this.touch(); }
  removePublication(id: number): void { this.publications.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onPublication(id: number, key: keyof Publication, event: Event): void { this.patch(this.publications, id, key, event); }
  addCourse(): void { this.courses.update((rows) => [...rows, blankCourse(this.nextId++)]); this.touch(); }
  removeCourse(id: number): void { this.courses.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onCourse(id: number, key: keyof Course, event: Event): void { this.patch(this.courses, id, key, event); }
  addMembership(): void { this.memberships.update((rows) => [...rows, blankMembership(this.nextId++)]); this.touch(); }
  removeMembership(id: number): void { this.memberships.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onMembership(id: number, key: keyof Membership, event: Event): void { this.patch(this.memberships, id, key, event); }
  addReference(): void { this.references.update((rows) => [...rows, blankReference(this.nextId++)]); this.touch(); }
  removeReference(id: number): void { this.references.update((rows) => rows.filter((row) => row.id !== id)); this.touch(); }
  onReference(id: number, key: keyof Reference, event: Event): void { this.patch(this.references, id, key, event); }

  private patch<T extends { id: number }>(source: { update: (fn: (rows: T[]) => T[]) => void }, id: number, key: keyof T, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    source.update((rows) => rows.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
    this.touch();
  }

  useTheme(id: ThemeId): void {
    this.theme.set(id);
    const suggested: Partial<Record<ThemeId, ColorId>> = {
      amber: 'ink', arch: 'sage', frame: 'ink', slate: 'ink', numbered: 'navy', portrait: 'ink', panel: 'navy', navybar: 'navy', cards: 'ink', boxed: 'navy'
    };
    const color = suggested[id];
    if (color) this.color.set(color);
    const fixed = THEME_PHOTO[id];
    if (fixed && fixed !== 'none') this.photoSide.set(fixed);
    this.step.set('edit');
    this.note.set('');
    this.touch();
  }

  showDesigns(): void {
    this.step.set('pick');
    this.note.set('');
    this.save();
  }

  pickColor(id: ColorId): void {
    this.color.set(id);
    this.touch();
  }

  pickPhotoSide(side: PhotoSide): void {
    this.photoSide.set(side);
    this.touch();
  }

  pickPage(page: PageSize): void {
    this.page.set(page);
    this.touch();
  }

  pickDensity(density: Density): void {
    this.density.set(density);
    this.touch();
  }

  async onPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.note.set('Add a JPEG, PNG, or WebP photo.');
      return;
    }
    try {
      this.photo.set(await shrinkPhoto(file));
      if (this.photoSide() === 'none') this.photoSide.set('left');
      this.note.set('Photo added on this device.');
      this.touch();
    } catch {
      this.note.set('That photo could not be read. Try a JPEG or PNG.');
    }
  }

  removePhoto(): void {
    this.photo.set('');
    if (!this.themeHasPhoto(this.theme())) this.photoSide.set('none');
    this.touch();
  }

  addSummary(line: string): void {
    this.profile.update((profile) => ({
      ...profile,
      summary: profile.summary.trim() ? `${profile.summary.trim()} ${line}` : line
    }));
    this.note.set('Added to the summary. Edit it so it matches your work.');
    this.touch();
  }

  addBullet(line: string): void {
    this.jobs.update((jobs) => {
      const next = jobs.length ? jobs.map((job) => ({ ...job })) : [blankJob(this.nextId++)];
      const last = next[next.length - 1];
      last.detail = last.detail.trim() ? `${last.detail.trim()}\n${line}` : line;
      return next;
    });
    this.note.set('Added to the latest role. Change the words to match what you did.');
    this.touch();
  }

  useSkills(line: string): void {
    const current = this.skillGroups().technical.trim();
    this.skillGroups.update((groups) => ({ ...groups, technical: current ? `${current}, ${line}` : line }));
    this.note.set('Skills added. Remove any that are not yours.');
    this.touch();
  }

  fixWriting(): void {
    let changes = 0;
    const profile = { ...this.profile() };
    (Object.keys(profile) as (keyof Profile)[]).forEach((key) => {
      if (key === 'email' || key === 'phone' || key === 'linkedin' || key === 'portfolio' || key === 'github') return;
      const fixed = polish(profile[key]);
      profile[key] = fixed.text;
      changes += fixed.changes;
    });
    this.profile.set(profile);
    this.jobs.update((jobs) => jobs.map((job) => this.polishRow(job, ['technologies'], (count) => { changes += count; })));
    this.schools.update((schools) => schools.map((school) => this.polishRow(school, ['grade'], (count) => { changes += count; })));
    this.projects.update((rows) => rows.map((row) => this.polishRow(row, ['url', 'repo', 'technologies'], (count) => { changes += count; })));
    this.certificates.update((rows) => rows.map((row) => this.polishRow(row, ['url', 'credential'], (count) => { changes += count; })));
    this.languages.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.awards.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.achievements.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.internships.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.volunteering.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.publications.update((rows) => rows.map((row) => this.polishRow(row, ['url'], (count) => { changes += count; })));
    this.courses.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.memberships.update((rows) => rows.map((row) => this.polishRow(row, [], (count) => { changes += count; })));
    this.references.update((rows) => rows.map((row) => this.polishRow(row, ['contact'], (count) => { changes += count; })));
    const groups = { ...this.skillGroups() };
    (Object.keys(groups) as (keyof SkillGroups)[]).forEach((key) => {
      const fixed = titleList(groups[key]);
      groups[key] = fixed.text;
      changes += fixed.changes;
    });
    this.skillGroups.set(groups);
    const hobbies = titleList(this.interests());
    this.interests.set(hobbies.text);
    changes += hobbies.changes;
    this.note.set(changes ? `Fixed ${changes} ${changes === 1 ? 'spot' : 'spots'} on this device.` : 'Nothing to fix in these fields.');
    this.save();
  }

  clear(): void {
    if (!this.confirmClear()) {
      this.confirmClear.set(true);
      this.note.set('Click Clear again to erase this CV from the browser.');
      return;
    }
    this.profile.set({ ...EMPTY_PROFILE });
    this.jobs.set([blankJob(1)]);
    this.schools.set([blankSchool(1)]);
    this.skillGroups.set({ ...EMPTY_SKILLS });
    this.projects.set([]);
    this.certificates.set([]);
    this.languages.set([]);
    this.awards.set([]);
    this.achievements.set([]);
    this.internships.set([]);
    this.volunteering.set([]);
    this.publications.set([]);
    this.courses.set([]);
    this.memberships.set([]);
    this.interests.set('');
    this.references.set([]);
    this.opened.set([]);
    this.theme.set('classic');
    this.color.set('ink');
    this.photo.set('');
    this.photoSide.set('none');
    this.page.set('a4');
    this.density.set('regular');
    this.step.set('pick');
    this.nextId = 2;
    this.confirmClear.set(false);
    localStorage.removeItem(DRAFT_KEY);
    this.note.set('Cleared. Nothing was uploaded.');
  }

  savePdf(): void {
    const node = this.host.nativeElement.querySelector('.cv-live') as HTMLElement | null;
    if (!node) return;
    const popup = window.open('', '_blank', 'noopener,noreferrer,width=900,height=700');
    if (!popup) {
      this.note.set('Allow pop-ups, then click Save as PDF again.');
      return;
    }
    const styles = [...document.querySelectorAll('style')].map((style) => style.textContent ?? '').join('\n');
    const title = this.profile().name.trim() || 'CV';
    popup.document.open();
    popup.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)} — CV</title><style>${styles}
      @page { size: ${this.page() === 'letter' ? 'Letter' : 'A4'}; margin: 12mm; }
      html, body { margin: 0; background: #fff; }
      .cv-sheet { width: auto; max-width: none; min-height: 0; margin: 0; box-shadow: none; }
    </style></head><body>${node.outerHTML}</body></html>`);
    popup.document.close();
    popup.focus();
    window.setTimeout(() => popup.print(), 250);
    this.note.set('Choose Save as PDF in the print dialog. The CV stays on this device.');
  }

  private touch(): void {
    this.confirmClear.set(false);
    this.save();
  }

  private save(): void {
    const draft: Draft = {
      profile: this.profile(),
      jobs: this.jobs(),
      schools: this.schools(),
      skillGroups: this.skillGroups(),
      projects: this.projects(),
      certificates: this.certificates(),
      languages: this.languages(),
      awards: this.awards(),
      achievements: this.achievements(),
      internships: this.internships(),
      volunteering: this.volunteering(),
      publications: this.publications(),
      courses: this.courses(),
      memberships: this.memberships(),
      interests: this.interests(),
      references: this.references(),
      opened: this.opened(),
      theme: this.theme(),
      color: this.color(),
      photo: this.photo(),
      photoSide: this.photoSide(),
      page: this.page(),
      density: this.density(),
      started: this.step() === 'edit'
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }

  private polishRow<T extends { id: number }>(row: T, skip: (keyof T)[], count: (changes: number) => void): T {
    const next = { ...row };
    (Object.keys(next) as (keyof T)[]).forEach((key) => {
      if (key === 'id' || skip.includes(key) || typeof next[key] !== 'string') return;
      const fixed = polish(next[key] as string);
      next[key] = fixed.text as T[keyof T];
      count(fixed.changes);
    });
    return next;
  }

  private sheetPhotoSide(theme: ThemeId, chosen: PhotoSide): PhotoSide {
    return THEME_PHOTO[theme] ?? chosen;
  }

  private makeView(view: Omit<SheetView, 'accent' | 'soft' | 'mark'>): SheetView {
    const color = this.palette.find((item) => item.id === this.color()) ?? this.palette[0];
    return { ...view, accent: color.accent, soft: color.soft, mark: color.mark };
  }
}

type Draft = {
  profile: Profile;
  jobs: Job[];
  schools: School[];
  skillGroups: SkillGroups;
  projects: Project[];
  certificates: Certificate[];
  languages: Language[];
  awards: Award[];
  achievements: Achievement[];
  internships: Internship[];
  volunteering: Volunteer[];
  publications: Publication[];
  courses: Course[];
  memberships: Membership[];
  interests: string;
  references: Reference[];
  opened: ExtraKey[];
  theme: ThemeId;
  color: ColorId;
  photo: string;
  photoSide: PhotoSide;
  page: PageSize;
  density: Density;
  started: boolean;
};

function blankJob(id: number): Job {
  return { id, role: '', company: '', employment: 'Full time', location: '', dates: '', detail: '', achievements: '', technologies: '' };
}

function blankSchool(id: number): School {
  return { id, school: '', credential: '', field: '', dates: '', grade: '' };
}

function blankProject(id: number): Project {
  return { id, name: '', detail: '', role: '', technologies: '', url: '', repo: '' };
}

function blankCertificate(id: number): Certificate {
  return { id, name: '', issuer: '', date: '', credential: '', url: '' };
}

function blankLanguage(id: number): Language { return { id, name: '', level: '' }; }
function blankAward(id: number): Award { return { id, name: '', organization: '', date: '' }; }
function blankAchievement(id: number): Achievement { return { id, title: '', detail: '' }; }
function blankInternship(id: number): Internship { return { id, company: '', role: '', dates: '', detail: '' }; }
function blankVolunteer(id: number): Volunteer { return { id, organization: '', role: '', dates: '' }; }
function blankPublication(id: number): Publication { return { id, title: '', publisher: '', date: '', url: '' }; }
function blankCourse(id: number): Course { return { id, name: '', platform: '', date: '' }; }
function blankMembership(id: number): Membership { return { id, organization: '', kind: '' }; }
function blankReference(id: number): Reference { return { id, name: '', role: '', contact: '' }; }

function titleList(text: string): { text: string; changes: number } {
  const cleaned = polish(text);
  let changes = cleaned.changes;
  const titled = cleaned.text.replace(/(^|,\s*)([a-z])/g, (_match, lead: string, letter: string) => {
    changes += 1;
    return lead + letter.toUpperCase();
  });
  return { text: titled, changes };
}

function polish(text: string): { text: string; changes: number } {
  let changes = 0;
  let next = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ ]{2,}/g, ' ');
  if (next !== text) changes += 1;
  next = next.replace(/\b([A-Za-z']+)\b/g, (word) => {
    if (word === 'i') {
      changes += 1;
      return 'I';
    }
    const fixed = WORDS[word.toLowerCase()];
    if (!fixed || fixed.toLowerCase() === word.toLowerCase()) return word;
    changes += 1;
    return word[0] === word[0].toUpperCase() ? fixed[0].toUpperCase() + fixed.slice(1) : fixed;
  });
  const capped = next.replace(/(^|[.!?]\s+)([a-z])/g, (_match, lead: string, letter: string) => {
    changes += 1;
    return lead + letter.toUpperCase();
  });
  return { text: capped.trim(), changes };
}

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Draft & { skills?: string; profile: Profile & { link?: string } };
    if (!draft || typeof draft.profile !== 'object' || !Array.isArray(draft.jobs) || !Array.isArray(draft.schools)) return null;
    if (!draft.profile.linkedin && draft.profile.link) draft.profile.linkedin = draft.profile.link;
    draft.profile = { ...EMPTY_PROFILE, ...draft.profile };
    draft.skillGroups = { ...EMPTY_SKILLS, ...(draft.skillGroups ?? {}), technical: draft.skillGroups?.technical || (typeof draft.skills === 'string' ? draft.skills : '') };
    draft.projects = Array.isArray(draft.projects) ? draft.projects : [];
    draft.certificates = Array.isArray(draft.certificates) ? draft.certificates : [];
    draft.languages = Array.isArray(draft.languages) ? draft.languages : [];
    draft.awards = Array.isArray(draft.awards) ? draft.awards : [];
    draft.achievements = Array.isArray(draft.achievements) ? draft.achievements : [];
    draft.internships = Array.isArray(draft.internships) ? draft.internships : [];
    draft.volunteering = Array.isArray(draft.volunteering) ? draft.volunteering : [];
    draft.publications = Array.isArray(draft.publications) ? draft.publications : [];
    draft.courses = Array.isArray(draft.courses) ? draft.courses : [];
    draft.memberships = Array.isArray(draft.memberships) ? draft.memberships : [];
    draft.references = Array.isArray(draft.references) ? draft.references : [];
    if (typeof draft.interests !== 'string') draft.interests = '';
    draft.opened = Array.isArray(draft.opened) ? draft.opened : [];
    if (!THEME_CATALOG.some((item) => item.id === draft.theme)) draft.theme = 'classic';
    if (!['ink', 'navy', 'gold', 'forest', 'wine', 'teal', 'sage'].includes(draft.color)) draft.color = 'ink';
    if (!['none', 'left', 'right'].includes(draft.photoSide)) draft.photoSide = 'none';
    if (draft.page !== 'a4' && draft.page !== 'letter') draft.page = 'a4';
    if (draft.density !== 'regular' && draft.density !== 'tight') draft.density = 'regular';
    if (typeof draft.photo !== 'string') draft.photo = '';
    if (typeof draft.started !== 'boolean') draft.started = Boolean(draft.profile?.name || draft.profile?.summary);
    return draft;
  } catch {
    return null;
  }
}

async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 256;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('photo');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char);
}
