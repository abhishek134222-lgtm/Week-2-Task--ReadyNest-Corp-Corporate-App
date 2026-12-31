import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Mail, MapPin } from 'lucide-react';
import { Logo } from './Logo';
import { COMPANY } from '../config/company';

export function Footer() {
  return (
    <footer className="bg-[#06070c]/90 backdrop-blur-xl text-white border-t border-white/10 pb-20 md:pb-10">
      <div className="max-w-[88rem] mx-auto px-4 sm:px-8 pt-[clamp(3rem,6vw,5rem)] pb-10 space-y-12">
        {/* Call to Action */}
        <div className="rounded-[2rem] border border-white/15 bg-white/[0.05] backdrop-blur-xl p-[clamp(1.75rem,4vw,3.5rem)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
              Start a conversation
            </p>
            <h2 className="text-[clamp(1.5rem,3vw,2.5rem)] font-bold tracking-[-0.03em] leading-[1.1] text-white">
              Ready to build or grow with {COMPANY.name}?
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold bg-[#4f46e5] hover:bg-indigo-500 text-white transition-colors"
            >
              <span>Contact Us</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/careers"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold border border-white/20 hover:bg-white/10 text-white transition-colors"
            >
              <span>Open Roles</span>
            </Link>
          </div>
        </div>

        {/* Footer Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-4">
            <Logo className="[&_span]:text-white" />
            <p className="text-sm text-slate-300 max-w-xs leading-relaxed">
              {COMPANY.tagline}
            </p>
            <div className="space-y-2 text-xs text-slate-300 pt-1">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-400" />
                <span>{COMPANY.contact.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                <a href={`mailto:${COMPANY.contact.email}`} className="hover:underline">
                  {COMPANY.contact.email}
                </a>
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="text-slate-200 hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="text-slate-200 hover:text-white transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link to="/careers" className="text-slate-200 hover:text-white transition-colors">
                  Careers
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-200 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              Platforms &amp; Social
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={COMPANY.links.internship}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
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
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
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
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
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
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
                >
                  <span>Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} {COMPANY.name}. All rights reserved.</p>
          <Link to="/login" className="hover:text-white transition-colors">
            Workforce Portal Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
