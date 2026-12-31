import { Link } from 'react-router-dom';
import { ExternalLink, Mail, MapPin } from 'lucide-react';
import { Logo } from './Logo';
import { COMPANY } from '../config/company';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <Logo />
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
            {COMPANY.tagline}
          </p>
          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-1">
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-600 dark:text-sky-400" />
              <span>{COMPANY.contact.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-sky-400" />
              <a href={`mailto:${COMPANY.contact.email}`} className="hover:underline">
                {COMPANY.contact.email}
              </a>
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            Company
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/about" className="text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/services" className="text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400">
                Services
              </Link>
            </li>
            <li>
              <Link to="/careers" className="text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400">
                Careers
              </Link>
            </li>
            <li>
              <Link to="/contact" className="text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400">
                Contact
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            Platforms &amp; Social
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                href={COMPANY.links.internship}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400"
              >
                <span>Internships</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
            <li>
              <a
                href={COMPANY.links.learn}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400"
              >
                <span>Learning Platform</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
            <li>
              <a
                href={COMPANY.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
            <li>
              <a
                href={COMPANY.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400"
              >
                <span>Instagram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 border-t border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <p>&copy; {new Date().getFullYear()} {COMPANY.name}. All rights reserved.</p>
        <Link to="/login" className="hover:underline">
          Workforce Portal Login
        </Link>
      </div>
    </footer>
  );
}
