import { Component, HostListener } from '@angular/core';

type OfferPrice = {
  name: string;
  was: string;
  now: string;
};

type OfferGroup = {
  title: string;
  items: OfferPrice[];
};

type OfferSample = {
  src: string;
  alt: string;
  caption: string;
};

type SampleGroup = {
  id: string;
  title: string;
  items: OfferSample[];
};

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
export class OffersPage {
  readonly whatsapp =
    'https://wa.me/917049898326?text=' +
    encodeURIComponent('Hi Akanshu, I saw the 50% off website offer and I want to talk about a project.');
  readonly phone = 'tel:+918429245754';
  readonly email = 'mailto:vishwakarmaakanshu@gmail.com';

  readonly groups: OfferGroup[] = [
    {
      title: 'Personal website',
      items: [
        { name: 'About and contact', was: '₹15,000', now: '₹7,500' },
        { name: 'With a blog', was: '₹25,000', now: '₹12,500' },
        { name: 'With a photo gallery', was: '₹28,000', now: '₹14,000' },
        { name: 'With resume and projects', was: '₹30,000', now: '₹15,000' }
      ]
    },
    {
      title: 'Business website',
      items: [
        { name: 'About 5 pages', was: '₹35,000', now: '₹17,500' },
        { name: 'With an enquiry form', was: '₹45,000', now: '₹22,500' }
      ]
    },
    {
      title: 'Landing page',
      items: [
        { name: 'Single page', was: '₹12,000', now: '₹6,000' },
        { name: 'With a lead form', was: '₹18,000', now: '₹9,000' }
      ]
    },
    {
      title: 'Portfolio',
      items: [
        { name: 'Personal portfolio', was: '₹20,000', now: '₹10,000' },
        { name: 'With case studies', was: '₹35,000', now: '₹17,500' },
        { name: 'With a resume page', was: '₹28,000', now: '₹14,000' }
      ]
    },
    {
      title: 'Web app',
      items: [
        { name: 'Dashboard', was: '₹60,000', now: '₹30,000' },
        { name: 'Admin panel', was: '₹80,000', now: '₹40,000' },
        { name: 'Custom tool', was: '₹70,000', now: '₹35,000' }
      ]
    },
    {
      title: 'Mobile app',
      items: [
        { name: 'Android or iPhone', was: '₹80,000', now: '₹40,000' },
        { name: 'Android and iPhone', was: '₹1,20,000', now: '₹60,000' }
      ]
    }
  ];

  readonly samples: SampleGroup[] = [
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
    { id: 'sample-medicine', title: 'Online medicine', items: businessSamples('medicine', 'Online medicine', 3) }
  ];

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
}
