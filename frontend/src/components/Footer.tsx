import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <Logo />
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
            ReadyNestCorp builds reliable enterprise software, workforce operations systems, and cloud-ready digital platforms.
          </p>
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
            Workforce Portal
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/login" className="text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400">
                Employee Sign In
              </Link>
            </li>
            <li>
              <Link to="/register" className="text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-400">
                Create Employee Account
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 border-t border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <p>&copy; {new Date().getFullYear()} ReadyNestCorp. All rights reserved.</p>
        <p>Built with Spring Boot, React &amp; Tailwind CSS.</p>
      </div>
    </footer>
  );
}
