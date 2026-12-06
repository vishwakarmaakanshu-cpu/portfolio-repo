import { Routes } from '@angular/router';
import { AboutPage } from './pages/about/about';
import { ContactPage } from './pages/contact/contact';
import { DesignsPage } from './pages/designs/designs';
import { ExperiencePage } from './pages/experience/experience';
import { HomePage } from './pages/home/home';
import { ProjectsPage } from './pages/projects/projects';
import { OffersPage } from './pages/offers/offers';
import { ResumePage } from './pages/resume/resume';
import { SkillsPage } from './pages/skills/skills';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Akanshu Vishwakarma — Software Engineer & UI/UX' },
  { path: 'about', component: AboutPage, title: 'About — Akanshu Vishwakarma' },
  { path: 'experience', component: ExperiencePage, title: 'Experience — Akanshu Vishwakarma' },
  { path: 'skills', component: SkillsPage, title: 'Skills — Akanshu Vishwakarma' },
  { path: 'projects', component: ProjectsPage, title: 'Projects — Akanshu Vishwakarma' },
  { path: 'designs', component: DesignsPage, title: 'UI/UX — Akanshu Vishwakarma' },
  { path: 'resume', component: ResumePage, title: 'Resume — Akanshu Vishwakarma' },
  { path: 'contact', component: ContactPage, title: 'Contact — Akanshu Vishwakarma' },
  { path: 'offers', component: OffersPage, title: 'Pricing — Akanshu Vishwakarma' },
  {
    path: 'convert',
    loadComponent: () => import('./convert/convert-page').then((module) => module.ConvertPage),
    title: 'File converter — Akanshu Vishwakarma'
  },
  {
    path: 'kundli',
    loadComponent: () => import('./jyotish/kundli').then((module) => module.KundliPage),
    title: 'Kundali — Akanshu Vishwakarma'
  },
  {
    path: 'match',
    loadComponent: () => import('./jyotish/kundli').then((module) => module.KundliPage),
    title: 'Kundali matching — Akanshu Vishwakarma'
  },
  {
    path: 'calendar',
    loadComponent: () => import('./jyotish/calendar').then((module) => module.CalendarPage),
    title: 'Hindu calendar — Akanshu Vishwakarma'
  },
  {
    path: 'svg',
    loadComponent: () => import('./studio/svg-maker').then((module) => module.SvgMakerPage),
    title: 'SVG maker — Akanshu Vishwakarma'
  },
  {
    path: 'logo',
    loadComponent: () => import('./studio/logo-maker').then((module) => module.LogoMakerPage),
    title: 'Logo maker — Akanshu Vishwakarma'
  },
  {
    path: 'photo',
    loadComponent: () => import('./studio/photo-studio').then((module) => module.PhotoStudioPage),
    title: 'Photo studio — Akanshu Vishwakarma'
  },
  { path: '**', redirectTo: '' }
];
