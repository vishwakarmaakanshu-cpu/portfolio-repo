import { afterNextRender, Component, computed, ElementRef, HostListener, inject, OnDestroy, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

type Currency = 'inr' | 'usd';

type OfferPrice = {
  name: string;
  was: number;
  now: number;
};

type OfferGroup = {
  title: string;
  blurb: string;
  mark: 'person' | 'business' | 'landing' | 'portfolio' | 'webapp' | 'mobile';
  popular?: boolean;
  items: OfferPrice[];
};

type OfferSample = {
  src: string;
  alt: string;
  caption: string;
};

type SampleCat = 'website' | 'webapp' | 'ios' | 'android';

type SampleGroup = {
  id: string;
  title: string;
  cat: SampleCat;
  items: OfferSample[];
};

function tagSamples(groups: Array<Omit<SampleGroup, 'cat'>>): SampleGroup[] {
  return groups.map((group) => ({
    ...group,
    cat: group.id === 'sample-webapp' ? 'webapp' : 'website'
  }));
}

function themeSample(src: string, caption: string, alt: string): OfferSample {
  return { src, alt, caption };
}

function businessSamples(folder: string, title: string, count = 3): OfferSample[] {
  return Array.from({ length: count }, (_, index) => index + 1).map((number) => {
    const id = String(number).padStart(2, '0');
    return {
      src: `chat-samples/${folder}/${folder}-${id}.jpg`,
      alt: `${title} website design sample ${number}`,
      caption: `Sample ${number}`
    };
  });
}

@Component({
  selector: 'app-offers',
  templateUrl: './offers.html',
  styleUrl: './offers.css',
  host: { id: 'main' }
})
export class OffersPage implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private equalize?: ResizeObserver;
  private matching = false;
  readonly currency = signal<Currency>(this.countryCurrency());
  private readonly usdPerInr = signal(1 / 92.94);
  readonly category = signal<SampleCat | null>(null);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const cat = params.get('cat');
      const next = cat === 'website' || cat === 'webapp' || cat === 'ios' || cat === 'android' ? cat : null;
      this.category.set(next);
      if (!next) {
        return;
      }
      window.setTimeout(() => {
        document.getElementById('offer-samples')?.scrollIntoView({ block: 'start' });
      }, 40);
    });
    afterNextRender(() => {
      const grid = this.host.nativeElement.querySelector('.price-grid');
      if (!grid) return;
      this.equalize = new ResizeObserver(() => this.matchCardHeights());
      this.equalize.observe(grid);
      this.matchCardHeights();
      void this.useVisitorCountry();
      void this.loadDollarRate();
    });
  }

  ngOnDestroy(): void {
    this.equalize?.disconnect();
  }

  private matchCardHeights(): void {
    if (this.matching) return;
    const cards = [...this.host.nativeElement.querySelectorAll('.price-card')] as HTMLElement[];
    if (!cards.length) return;
    this.matching = true;
    cards.forEach((card) => {
      card.style.minHeight = '';
    });
    if (window.innerWidth > 640) {
      const tallest = Math.max(...cards.map((card) => card.getBoundingClientRect().height));
      const height = `${Math.ceil(tallest)}px`;
      cards.forEach((card) => {
        card.style.minHeight = height;
      });
    }
    requestAnimationFrame(() => {
      this.matching = false;
    });
  }

  readonly whatsapp =
    'https://wa.me/917049898326?text=' +
    encodeURIComponent('Hi Akanshu, I saw the 60% off website offer and I want to talk about a project.');
  readonly phone = 'tel:+918429245754';
  readonly email = 'mailto:vishwakarmaakanshu@gmail.com';

  setCurrency(next: Currency): void {
    this.currency.set(next);
    setTimeout(() => this.matchCardHeights());
  }

  money(amountInr: number): string {
    if (this.currency() === 'inr') {
      return `₹ ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amountInr)}`;
    }
    const dollars = Math.round(amountInr * this.usdPerInr());
    return `$ ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(dollars)}`;
  }

  quoteLink(title: string): string {
    return (
      'https://wa.me/917049898326?text=' +
      encodeURIComponent(`Hi Akanshu, I want to talk about a ${title.toLowerCase()}.`)
    );
  }

  readonly groups: OfferGroup[] = [
    {
      title: 'Personal website',
      blurb: 'A site for one person, with an about page, contact, and room to add more.',
      mark: 'person',
      items: [
        { name: 'About and contact', was: 15000, now: 6000 },
        { name: 'With a blog', was: 25000, now: 10000 },
        { name: 'With a photo gallery', was: 28000, now: 11200 },
        { name: 'With resume and projects', was: 30000, now: 12000 }
      ]
    },
    {
      title: 'Business website',
      blurb: 'A company site of about ten pages, with space for an enquiry form.',
      mark: 'business',
      popular: true,
      items: [
        { name: 'About 10 pages', was: 35000, now: 14000 },
        { name: 'With an enquiry form', was: 45000, now: 18000 }
      ]
    },
    {
      title: 'Landing page',
      blurb: 'One page built around a single offer, with an optional lead form.',
      mark: 'landing',
      items: [
        { name: 'Single page', was: 12000, now: 4800 },
        { name: 'With a lead form', was: 18000, now: 7200 }
      ]
    },
    {
      title: 'Portfolio',
      blurb: 'Selected work, case studies, and a resume page people can open.',
      mark: 'portfolio',
      items: [
        { name: 'Personal portfolio', was: 20000, now: 8000 },
        { name: 'With case studies', was: 35000, now: 14000 },
        { name: 'With a resume page', was: 28000, now: 11200 }
      ]
    },
    {
      title: 'Web app',
      blurb: 'A working tool: dashboard, admin panel, or a custom screen.',
      mark: 'webapp',
      items: [
        { name: 'Dashboard', was: 60000, now: 24000 },
        { name: 'Admin panel', was: 80000, now: 32000 },
        { name: 'Custom tool', was: 70000, now: 28000 }
      ]
    },
    {
      title: 'Mobile app',
      blurb: 'An app for Android, iPhone, or both phones together.',
      mark: 'mobile',
      items: [
        { name: 'Android or iPhone', was: 80000, now: 32000 },
        { name: 'Android and iPhone', was: 120000, now: 48000 }
      ]
    }
  ];

  readonly samples: SampleGroup[] = tagSamples([
    {
      id: 'sample-personal',
      title: 'Personal website',
      items: [
        themeSample(
          'chat-samples/sample-personal-dark.jpg',
          'Dark theme',
          'Sample of a dark personal website with a portrait and a short menu'
        ),
        themeSample(
          'chat-samples/sample-personal-light.jpg',
          'Light editorial',
          'Sample of a light personal website with three article cards'
        ),
        themeSample(
          'chat-samples/sample-personal-dark-work.jpg',
          'Work page',
          'Next page of the same dark personal site, showing selected work'
        )
      ]
    },
    {
      id: 'sample-business',
      title: 'Business website',
      items: [
        themeSample(
          'chat-samples/sample-business-navy.jpg',
          'Navy corporate',
          'Sample of a navy business website with three service cards'
        ),
        themeSample(
          'chat-samples/sample-business-navy-services.jpg',
          'Services page',
          'Next page of the same navy business site, showing the services'
        ),
        themeSample(
          'chat-samples/sample-business-navy-contact.jpg',
          'Contact page',
          'Next page of the same navy business site, with a contact form'
        )
      ]
    },
    {
      id: 'sample-landing',
      title: 'Landing page',
      items: [
        themeSample(
          'chat-samples/sample-landing-coral.jpg',
          'Bold landing',
          'Sample of a black landing page with a coral quote button'
        ),
        themeSample(
          'chat-samples/sample-landing-coral-how.jpg',
          'How it works',
          'Next page of the same landing site, showing three steps'
        ),
        themeSample(
          'chat-samples/sample-landing-coral-quote.jpg',
          'Quote form',
          'Next page of the same landing site, with a quote form'
        )
      ]
    },
    {
      id: 'sample-portfolio',
      title: 'Portfolio',
      items: [
        themeSample(
          'chat-samples/sample-portfolio-dark.jpg',
          'Dark gallery',
          'Sample of a black portfolio with four project photos'
        ),
        themeSample(
          'chat-samples/sample-portfolio-light.jpg',
          'Light case studies',
          'Sample of a light portfolio with two case studies'
        ),
        themeSample(
          'chat-samples/sample-portfolio-dark-case.jpg',
          'Case study',
          'Next page of the same dark portfolio, opening one project'
        )
      ]
    },
    {
      id: 'sample-webapp',
      title: 'Web app',
      items: [
        themeSample(
          'chat-samples/sample-webapp-dark.jpg',
          'Dark dashboard',
          'Sample of a dark web app dashboard with charts and a status table'
        ),
        themeSample(
          'chat-samples/sample-webapp-light.jpg',
          'Light admin',
          'Sample of a light admin panel with filters and a user table'
        ),
        themeSample(
          'chat-samples/sample-webapp-dark-alerts.jpg',
          'Alerts page',
          'Next screen of the same dark web app, showing the alerts list'
        )
      ]
    },
    { id: 'sample-restaurant', title: 'Restaurant', items: businessSamples('restaurant', 'Restaurant') },
    { id: 'sample-salon', title: 'Beauty salon', items: businessSamples('salon', 'Beauty salon') },
    { id: 'sample-parlour', title: "Men's parlour", items: businessSamples('parlour', "Men's parlour") },
    { id: 'sample-bakery', title: 'Bakery', items: businessSamples('bakery', 'Bakery') },
    { id: 'sample-dentist', title: 'Dentist', items: businessSamples('dentist', 'Dentist') },
    { id: 'sample-hospital', title: 'Doctor and hospital', items: businessSamples('hospital', 'Doctor and hospital') },
    { id: 'sample-bridal', title: 'Bridal and wedding wear', items: businessSamples('bridal', 'Bridal and wedding wear') },
    { id: 'sample-jewelry', title: 'Jewelry', items: businessSamples('jewelry', 'Jewelry') },
    { id: 'sample-toys', title: "Children's toy shop", items: businessSamples('toys', "Children's toy shop", 3) },
    { id: 'sample-shoes', title: 'Shoes and slippers', items: businessSamples('shoes', 'Shoes and slippers', 3) },
    { id: 'sample-sweets', title: 'Sweet shop', items: businessSamples('sweets', 'Sweet shop', 3) },
    {
      id: 'sample-carcare',
      title: 'Car wash, denting and servicing',
      items: businessSamples('carcare', 'Car wash, denting and servicing', 3)
    },
    { id: 'sample-realestate', title: 'Real estate', items: businessSamples('realestate', 'Real estate', 6) },
    { id: 'sample-pathlab', title: 'Pathology lab', items: businessSamples('pathlab', 'Pathology lab', 3) },
    { id: 'sample-furniture', title: 'Furniture showroom', items: businessSamples('furniture', 'Furniture showroom', 6) },
    { id: 'sample-mobileshop', title: 'Mobile shop', items: businessSamples('mobileshop', 'Mobile shop', 3) },
    { id: 'sample-books', title: 'Book shop', items: businessSamples('books', 'Book shop', 3) },
    { id: 'sample-jhoomer', title: 'Jhoomer shop', items: businessSamples('jhoomer', 'Jhoomer shop', 3) },
    { id: 'sample-bus', title: 'Bus booking', items: businessSamples('bus', 'Bus booking', 3) },
    { id: 'sample-hotel', title: 'Hotel booking', items: businessSamples('hotel', 'Hotel booking', 3) },
    { id: 'sample-travel', title: 'Travel agency', items: businessSamples('travel', 'Travel agency', 3) },
    { id: 'sample-astrology', title: 'Astrology', items: businessSamples('astrology', 'Astrology', 3) },
    { id: 'sample-healthcare', title: 'Healthcare', items: businessSamples('medicine', 'Healthcare', 3) },
    {
      id: 'sample-education',
      title: 'Education',
      items: [...businessSamples('playschool', 'Education', 3), ...businessSamples('school', 'Education', 3)].map(
        (item, index) => ({ ...item, caption: `Sample ${index + 1}`, alt: `Education website design sample ${index + 1}` })
      )
    },
    { id: 'sample-college', title: 'College', items: businessSamples('college', 'College', 3) },
    { id: 'sample-news', title: 'News portal', items: businessSamples('news', 'News portal', 3) }
  ]);

  readonly visibleSamples = computed(() => {
    const cat = this.category();
    if (!cat) {
      return this.samples;
    }
    return this.samples.filter((group) => group.cat === cat);
  });

  categoryLabel(): string {
    switch (this.category()) {
      case 'website':
        return 'Website';
      case 'webapp':
        return 'Web app';
      case 'ios':
        return 'Mobile app (iOS)';
      case 'android':
        return 'Mobile app (Android)';
      default:
        return '';
    }
  }

  setCategory(cat: SampleCat | null): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { cat },
      queryParamsHandling: 'merge'
    });
  }

  active: OfferSample | null = null;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.active = null;
  }

  jump(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  openSample(sample: OfferSample): void {
    this.active = sample;
  }

  closeSample(): void {
    this.active = null;
  }

  private countryCurrency(): Currency {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta') return 'inr';
    const locales = navigator.languages?.length ? navigator.languages : [navigator.language];
    return locales.some((language) => /(?:^|[-_])IN$/i.test(language)) ? 'inr' : 'usd';
  }

  private async useVisitorCountry(): Promise<void> {
    if (this.countryCurrency() === 'inr') {
      this.currency.set('inr');
      return;
    }
    try {
      const response = await fetch('https://get.geojs.io/v1/ip/country.json');
      if (!response.ok) return;
      const data = (await response.json()) as { country?: string };
      if (data.country === 'IN') {
        this.currency.set('inr');
        setTimeout(() => this.matchCardHeights());
      }
    } catch {
      /* keep the timezone guess */
    }
  }

  private async loadDollarRate(): Promise<void> {
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!response.ok) return;
      const data = (await response.json()) as { rates?: { INR?: number } };
      const rupeesPerDollar = data.rates?.INR;
      if (!rupeesPerDollar || rupeesPerDollar <= 0) return;
      this.usdPerInr.set(1 / rupeesPerDollar);
      setTimeout(() => this.matchCardHeights());
    } catch {
      /* keep the fallback rate */
    }
  }
}
