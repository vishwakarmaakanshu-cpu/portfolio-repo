import { Title } from '@angular/platform-browser';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  inject
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { ChatWidget } from './chat/chat';
import { ipforkShots as ipforkGallery, monitoringShots as monitoringGallery, profitShots as profitGallery, proviewShots as proviewGallery } from './work-shots';

@Component({
  selector: 'app-root',
  imports: [ChatWidget, RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: {
    '[class.day]': 'dayMode'
  }
})
export class App implements AfterViewInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly view = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly homeTitle = typeof document !== 'undefined' ? document.title : '';
  private routeSub: Subscription | null = null;

  isScrolled = false;
  menuOpen = false;
  isMobile = false;
  dayMode = false;
  showPhoto = false;
  activeSection = 'home';
  offersOpen = false;
  toolOpen = false;
  kundliOpen = false;
  calendarOpen = false;
  svgOpen = false;
  logoOpen = false;
  photoOpen = false;
  studioOpen = false;
  mobileOpen = false;
  private studioCloseTimer = 0;
  private studioHovering = false;
  private studioSuppress = false;
  private mobileCloseTimer = 0;
  private mobileHovering = false;
  private routedPath = '';
  private offerCat = '';
  private convertSection = '';

  readonly monitoringShots = monitoringGallery;
  monitoringIndex = 0;
  readonly proviewShots = proviewGallery;
  readonly profitShots = profitGallery;
  profitIndex = 0;
  readonly ipforkShots = ipforkGallery;
  ipforkIndex = 0;
  reduceMotion = false;
  faqOpen = 0;
  faqTyped = '';
  faqWriting = false;
  private faqTimer = 0;
  private faqSpeakTimer = 0;
  private faqVoices: SpeechSynthesisVoice[] = [];
  readonly faqs = [
    {
      q: 'Who is Akanshu Vishwakarma?',
      a: 'I am a software engineer and UI/UX developer focused on modern, responsive, and user-friendly web applications. I aim for clean interfaces, solid performance, and a clear path through each screen.'
    },
    {
      q: 'What technologies do you work with?',
      a: 'I work with Angular, React.js, TypeScript, JavaScript, HTML5, CSS3, SCSS, Less, Bootstrap, and Material Design. I design in Figma, Photoshop, and Canva, and I connect the screens to REST APIs.'
    },
    {
      q: 'How much experience do you have?',
      a: 'I have 8 years in web development and UI/UX, since May 2017. That work covers responsive product screens, clean UI, and frontend engineering for operations tools and websites.'
    },
    {
      q: 'Do you take freelance projects?',
      a: 'Yes. I am open to freelance work, collaborations, and longer roles. If you have a product or a screen that needs a clearer interface, send an email.'
    },
    {
      q: 'Can you build custom websites from scratch?',
      a: 'Yes. I design and build custom websites around the brand, the goal, and the people using it, with a responsive layout and a smooth path through the pages.'
    }
  ];

  email = 'vishwakarmaakanshu@gmail.com';
  emailAlt = 'akanshuvish@gmail.com';
  phone = '+91-8429245754';
  whatsapp = '+91-7049898326';
  location = 'Hyderabad, India';
  linkedin = 'https://www.linkedin.com/in/akanshu-vishwakarma-ba810b17b';
  github = 'https://github.com/vishwakarmaakanshu-cpu';

  constructor() {
    this.isMobile = typeof window !== 'undefined' && window.innerWidth <= 1180;
    if (typeof window !== 'undefined') {
      this.dayMode = localStorage.getItem('theme') === 'day';
      document.documentElement.dataset['theme'] = this.dayMode ? 'day' : 'dark';
      this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.applyRoute(this.router.url);
      this.routeSub = this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.applyRoute(event.urlAfterRedirects);
        }
      });
      const synth = window.speechSynthesis;
      if (synth) {
        const loadVoices = (): void => {
          this.faqVoices = synth.getVoices();
        };
        loadVoices();
        synth.addEventListener('voiceschanged', loadVoices);
      }
    }
  }

  ngAfterViewInit(): void {
    this.updateActiveSection();
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    window.clearTimeout(this.studioCloseTimer);
    window.clearTimeout(this.mobileCloseTimer);
    document.body.style.overflow = '';
    this.stopFaqPlayback();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.isScrolled = window.scrollY > 12;
    this.updateActiveSection();
  }

  @HostListener('window:resize')
  onResize(): void {
    const nextMobile = window.innerWidth <= 1180;
    if (nextMobile !== this.isMobile) {
      this.closeStudio();
    }
    this.isMobile = nextMobile;

    if (!this.isMobile && this.menuOpen) {
      this.closeMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    const studioWasOpen = this.studioOpen;
    if (studioWasOpen) {
      this.studioSuppress = true;
    }
    this.closeMenu();
    if (studioWasOpen) {
      const toggle = this.host.nativeElement.querySelector('.studio-toggle') as HTMLButtonElement | null;
      toggle?.focus();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.studioOpen || !(event.target instanceof Node)) {
      return;
    }
    const studio = this.host.nativeElement.querySelector('.studio');
    if (studio && studio.contains(event.target)) {
      return;
    }
    this.closeStudio();
  }

  toggleTheme(): void {
    this.dayMode = !this.dayMode;
    localStorage.setItem('theme', this.dayMode ? 'day' : 'dark');
    document.documentElement.dataset['theme'] = this.dayMode ? 'day' : 'dark';
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
    document.body.style.overflow = this.menuOpen ? 'hidden' : '';
    this.closeStudio();
  }

  closeMenu(): void {
    this.menuOpen = false;
    document.body.style.overflow = '';
    this.closeStudio();
  }

  get studioActive(): boolean {
    return this.offersOpen || this.toolOpen || this.kundliOpen || this.calendarOpen || this.svgOpen || this.logoOpen || this.photoOpen;
  }

  get filesOpen(): boolean {
    return this.toolOpen && (this.convertSection === '' || this.convertSection === 'files');
  }

  get cvOpen(): boolean {
    return this.toolOpen && this.convertSection === 'cv';
  }

  get calcOpen(): boolean {
    return this.toolOpen && this.convertSection === 'calculator';
  }

  get currencyOpen(): boolean {
    return this.toolOpen && this.convertSection === 'currency';
  }

  get pricingOpen(): boolean {
    return this.offersOpen && !this.websiteOpen && !this.webappOpen && !this.iosOpen && !this.androidOpen;
  }

  get websiteOpen(): boolean {
    return this.offersOpen && this.offerCat === 'website';
  }

  get webappOpen(): boolean {
    return this.offersOpen && this.offerCat === 'webapp';
  }

  get iosOpen(): boolean {
    return this.offersOpen && this.offerCat === 'ios';
  }

  get androidOpen(): boolean {
    return this.offersOpen && this.offerCat === 'android';
  }

  get mobileCatOpen(): boolean {
    return this.iosOpen || this.androidOpen;
  }

  onMobileEnter(): void {
    if (this.isMobile) {
      return;
    }
    this.mobileHovering = true;
    this.openMobile();
  }

  onMobileLeave(): void {
    this.mobileHovering = false;
    if (this.isMobile) {
      return;
    }
    this.scheduleCloseMobile();
  }

  onMobileFocusIn(): void {
    if (this.isMobile) {
      return;
    }
    this.openMobile();
  }

  onMobileFocusOut(event: FocusEvent): void {
    if (this.isMobile || this.mobileHovering) {
      return;
    }
    const next = event.relatedTarget;
    const root = event.currentTarget;
    if (next instanceof Node && root instanceof Node && root.contains(next)) {
      return;
    }
    this.scheduleCloseMobile();
  }

  onMobileClick(): void {
    if (!this.isMobile) {
      this.openMobile();
      return;
    }
    this.mobileOpen = !this.mobileOpen;
  }

  private openMobile(): void {
    window.clearTimeout(this.mobileCloseTimer);
    this.mobileOpen = true;
  }

  private closeMobile(): void {
    window.clearTimeout(this.mobileCloseTimer);
    this.mobileOpen = false;
    this.mobileHovering = false;
  }

  private scheduleCloseMobile(): void {
    window.clearTimeout(this.mobileCloseTimer);
    this.mobileCloseTimer = window.setTimeout(() => {
      if (this.mobileHovering) {
        return;
      }
      this.mobileOpen = false;
    }, 180);
  }

  onStudioEnter(): void {
    if (this.isMobile) {
      return;
    }
    this.studioHovering = true;
    this.studioSuppress = false;
    this.openStudio();
  }

  onStudioLeave(): void {
    this.studioHovering = false;
    if (this.isMobile) {
      return;
    }
    this.scheduleCloseStudio();
  }

  onStudioFocusIn(): void {
    if (this.isMobile || this.studioSuppress) {
      return;
    }
    this.openStudio();
  }

  onStudioFocusOut(event: FocusEvent): void {
    if (this.isMobile || this.studioHovering) {
      return;
    }
    const next = event.relatedTarget;
    const root = event.currentTarget;
    if (next instanceof Node && root instanceof Node && root.contains(next)) {
      return;
    }
    this.scheduleCloseStudio();
  }

  onStudioClick(): void {
    if (this.isMobile) {
      this.studioOpen = !this.studioOpen;
      if (this.studioOpen) {
        requestAnimationFrame(() => {
          this.host.nativeElement.querySelector('.studio')?.scrollIntoView({ block: 'end', inline: 'nearest' });
        });
      }
      return;
    }
    this.studioSuppress = false;
    this.openStudio();
  }

  private openStudio(): void {
    window.clearTimeout(this.studioCloseTimer);
    this.studioOpen = true;
  }

  private closeStudio(): void {
    window.clearTimeout(this.studioCloseTimer);
    this.studioOpen = false;
    this.closeMobile();
  }

  private scheduleCloseStudio(): void {
    window.clearTimeout(this.studioCloseTimer);
    this.studioCloseTimer = window.setTimeout(() => {
      if (this.studioHovering) {
        return;
      }
      this.studioOpen = false;
    }, 180);
  }

  goTo(id: string, event: Event): void {
    event.preventDefault();
    this.closeMenu();
    if (this.pageOpen) {
      void this.router.navigateByUrl('/').then(() => {
        window.setTimeout(() => this.scrollToSection(id));
      });
      return;
    }
    this.scrollToSection(id);
  }

  toggleFaq(index: number): void {
    const closing = this.faqOpen === index;
    this.stopFaqPlayback();
    if (closing) {
      this.faqOpen = -1;
      return;
    }
    this.faqOpen = index;
    this.writeAndSpeak(this.faqs[index].a);
  }

  faqShown(answer: string): string {
    return this.faqWriting ? this.faqTyped : answer;
  }

  hideImage(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.style.display = 'none';
  }

  frameLabel(index: number, total: number): string {
    return `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }

  showShot(name: 'monitoring' | 'profit' | 'ipfork', index: number): void {
    this.writeIndex(name, index);
    this.centerThumb(name);
  }

  stepShot(name: 'monitoring' | 'profit' | 'ipfork', delta: number): void {
    const total = this.reelLength(name);
    const next = (this.readIndex(name) + delta + total) % total;
    this.showShot(name, next);
  }

  advanceShot(name: 'monitoring' | 'profit' | 'ipfork', event: AnimationEvent): void {
    if (!event.animationName.endsWith('reel-fill')) {
      return;
    }
    this.stepShot(name, 1);
  }

  private readIndex(name: 'monitoring' | 'profit' | 'ipfork'): number {
    if (name === 'monitoring') return this.monitoringIndex;
    if (name === 'profit') return this.profitIndex;
    return this.ipforkIndex;
  }

  private writeIndex(name: 'monitoring' | 'profit' | 'ipfork', index: number): void {
    if (name === 'monitoring') this.monitoringIndex = index;
    else if (name === 'profit') this.profitIndex = index;
    else this.ipforkIndex = index;
  }

  private reelLength(name: 'monitoring' | 'profit' | 'ipfork'): number {
    if (name === 'monitoring') return this.monitoringShots.length;
    if (name === 'profit') return this.profitShots.length;
    return this.ipforkShots.length;
  }

  private centerThumb(name: 'monitoring' | 'profit' | 'ipfork'): void {
    requestAnimationFrame(() => {
      const reel = this.host.nativeElement.querySelector(`[data-reel="${name}"]`);
      const active = reel?.querySelector('.thumbs button.active') as HTMLElement | null;
      const rail = active?.parentElement;
      if (!active || !rail) {
        return;
      }
      rail.scrollTo({
        left: active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2,
        behavior: this.reduceMotion ? 'auto' : 'smooth'
      });
    });
  }

  private writeAndSpeak(text: string): void {
    this.faqTyped = '';
    this.faqWriting = true;
    let shown = 0;
    let spokenTo = 0;
    const spoken = text.replace(/[./]/g, ' ');

    const paint = (): void => {
      this.faqTyped = text.slice(0, shown);
      if (shown >= text.length) {
        this.faqWriting = false;
        window.clearInterval(this.faqTimer);
      }
      this.view.detectChanges();
    };

    this.faqTimer = window.setInterval(() => {
      if (shown >= spokenTo) {
        return;
      }
      shown += 1;
      paint();
    }, 92);

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      spokenTo = text.length;
      return;
    }

    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = 'en-IN';
    utterance.rate = 0.84;
    utterance.pitch = 1.16;
    utterance.voice = this.maleVoice();

    const markSpoken = (index: number): void => {
      const nextSpace = spoken.indexOf(' ', Math.max(0, index));
      const next = nextSpace === -1 ? text.length : nextSpace + 1;
      spokenTo = Math.max(spokenTo, next);
    };

    utterance.onstart = () => markSpoken(0);
    utterance.onboundary = (event) => markSpoken(event.charIndex || 0);
    utterance.onend = () => {
      spokenTo = text.length;
    };
    utterance.onerror = () => {
      spokenTo = text.length;
    };

    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    synth.resume();
    synth.speak(utterance);

    window.clearTimeout(this.faqSpeakTimer);
    this.faqSpeakTimer = window.setTimeout(() => {
      if (spokenTo === 0 && this.faqOpen >= 0) {
        spokenTo = text.length;
      }
    }, 1400);
  }

  private maleVoice(): SpeechSynthesisVoice | null {
    const voices = this.faqVoices.length ? this.faqVoices : window.speechSynthesis.getVoices();
    const female = /zira|hazel|heera|sonia|susan|samantha|victoria|aria|jenny|natasha|neerja|swara|kalpana|pallavi|female/i;
    const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en') && !female.test(voice.name));
    const clearerMale = [/guy/i, /mark/i, /google uk english male/i, /daniel|james|brian|alex/i, /ravi|rishi/i, /george/i, /david|fred|\bmale\b/i];
    for (const pattern of clearerMale) {
      const match = english.find((voice) => pattern.test(voice.name));
      if (match) {
        return match;
      }
    }
    return english[0] ?? null;
  }

  private stopFaqPlayback(): void {
    window.clearInterval(this.faqTimer);
    window.clearTimeout(this.faqSpeakTimer);
    this.faqWriting = false;
    this.faqTyped = '';
    if (typeof window !== 'undefined') {
      window.speechSynthesis?.cancel();
    }
  }

  get pageOpen(): boolean {
    return this.offersOpen || this.toolOpen || this.kundliOpen || this.calendarOpen || this.svgOpen || this.logoOpen || this.photoOpen;
  }

  private applyRoute(url: string): void {
    const hashless = url.split('#')[0];
    const queryIndex = hashless.indexOf('?');
    const path = queryIndex === -1 ? hashless : hashless.slice(0, queryIndex);
    const query = queryIndex === -1 ? '' : hashless.slice(queryIndex + 1);
    const params = new URLSearchParams(query);
    const pathChanged = path !== this.routedPath;
    this.routedPath = path;
    this.offerCat = params.get('cat') ?? '';
    this.convertSection = params.get('section') ?? '';
    const on = (route: string): boolean => path === route || path.endsWith(route);
    this.offersOpen = on('/offers');
    this.toolOpen = on('/convert');
    this.kundliOpen = on('/kundli') || on('/match');
    this.calendarOpen = on('/calendar');
    this.svgOpen = on('/svg');
    this.logoOpen = on('/logo');
    this.photoOpen = on('/photo');
    if (typeof document === 'undefined') {
      return;
    }
    const scrollTop = (): void => {
      if (pathChanged) {
        window.scrollTo({ top: 0 });
      }
    };
    if (this.offersOpen) {
      this.activeSection = '';
      this.title.setTitle('Pricing — Akanshu Vishwakarma');
      scrollTop();
      return;
    }
    if (this.toolOpen) {
      this.activeSection = '';
      const sectionTitle =
        this.convertSection === 'cv'
          ? 'CV maker'
          : this.convertSection === 'calculator'
            ? 'Calculator'
            : this.convertSection === 'currency'
              ? 'Currency'
              : 'File converter';
      this.title.setTitle(`${sectionTitle} — Akanshu Vishwakarma`);
      scrollTop();
      return;
    }
    if (this.kundliOpen) {
      this.activeSection = '';
      this.title.setTitle(on('/match') ? 'Kundali matching — Akanshu Vishwakarma' : 'Kundali — Akanshu Vishwakarma');
      scrollTop();
      return;
    }
    if (this.calendarOpen) {
      this.activeSection = '';
      this.title.setTitle('Hindu calendar — Akanshu Vishwakarma');
      scrollTop();
      return;
    }
    if (this.svgOpen) {
      this.activeSection = '';
      this.title.setTitle('SVG maker — Akanshu Vishwakarma');
      scrollTop();
      return;
    }
    if (this.logoOpen) {
      this.activeSection = '';
      this.title.setTitle('Logo maker — Akanshu Vishwakarma');
      scrollTop();
      return;
    }
    if (this.photoOpen) {
      this.activeSection = '';
      this.title.setTitle('Photo studio — Akanshu Vishwakarma');
      scrollTop();
      return;
    }
    if (this.homeTitle) {
      this.title.setTitle(this.homeTitle);
    }
  }

  private scrollToSection(id: string): void {
    this.activeSection = id;
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private updateActiveSection(): void {
    if (this.pageOpen) {
      this.activeSection = '';
      return;
    }
    const sections = this.host.nativeElement.querySelectorAll('section[id]');
    const marker = 160;
    let current = 'home';

    sections.forEach((section: Element) => {
      if (section.getBoundingClientRect().top <= marker) {
        current = section.id;
      }
    });

    if (current === 'resume') {
      current = 'designs';
    }

    const page = document.documentElement;
    if (window.innerHeight + window.scrollY >= page.scrollHeight - 8) {
      current = 'contact';
    }

    this.activeSection = current;
  }
}
