import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import { LanguageSwitcher, ThemeToggle } from '@/components/ui/index.js'

function HomePage() {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen overflow-hidden bg-canvas text-ink transition-colors duration-300 dark:bg-[#171d19] dark:text-[#edf2ec]">
      <header className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 py-5 sm:px-9 lg:px-16 lg:py-7">
        <a
          href="#top"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-leaf-600"
        >
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="font-display text-[17px] font-extrabold tracking-[-0.06em]">
            folio<span className="text-leaf-600 dark:text-[#9bc3a1]">hub</span>
          </span>
        </a>
        <nav
          aria-label={t('nav.label')}
          className="hidden items-center gap-9 text-[13px] font-medium text-muted dark:text-[#aab5ad] md:flex"
        >
          <a className="nav-link" href="#how">
            {t('nav.how')}
          </a>
          <a className="nav-link" href="#principles">
            {t('nav.principles')}
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link className="header-cta" to="/login">
            {t('nav.signIn')}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section
          id="top"
          className="hero-section mx-auto grid w-full max-w-[1440px] items-center gap-14 px-5 pb-20 pt-12 sm:px-9 sm:pb-28 sm:pt-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:px-16 lg:pb-36 lg:pt-[5.4rem]"
        >
          <div className="hero-copy relative z-[1] max-w-[590px]">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              {t('hero.eyebrow')}
            </div>
            <h1 className="mt-7 font-display text-[clamp(3.5rem,7.1vw,6.8rem)] font-semibold leading-[0.99] tracking-[-0.075em]">
              {t('hero.titleA')}
              <br />
              <span className="title-accent">{t('hero.titleB')}</span>
            </h1>
            <p className="mt-7 max-w-[450px] text-[16px] leading-[1.8] text-muted dark:text-[#aab5ad] sm:text-[17px]">
              {t('hero.description')}
            </p>
            <div id="get-started" className="mt-9 flex flex-col gap-3 min-[420px]:flex-row">
              <a href="#how" className="primary-button">
                {t('hero.cta')}
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a href="#principles" className="secondary-button">
                {t('hero.secondary')}
                <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
            <div className="mt-9 flex items-center gap-3 text-[12px] font-medium text-muted dark:text-[#aab5ad]">
              <span className="avatar-stack" aria-hidden="true">
                <i>R</i>
                <i>A</i>
                <i>M</i>
              </span>
              <span>{t('hero.note')}</span>
            </div>
          </div>

          <div className="visual-wrap" aria-label={t('preview.aria')} role="img">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />
            <div className="floating-note note-top">
              <span className="note-icon">✳</span>
              <span>{t('preview.noteTop')}</span>
              <span className="note-check">✓</span>
            </div>
            <div className="portfolio-card">
              <div className="portfolio-topline">
                <span className="mini-brand">
                  <span className="brand-mark small">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  foliohub
                </span>
                <span className="portfolio-menu">•••</span>
              </div>
              <div className="profile-row">
                <div className="portrait" aria-hidden="true">
                  <div className="portrait-hair" />
                  <div className="portrait-face" />
                  <div className="portrait-body" />
                </div>
                <div>
                  <div className="profile-status">
                    <span />
                    {t('preview.available')}
                  </div>
                  <div className="profile-name">{t('preview.name')}</div>
                  <div className="profile-role">{t('preview.role')}</div>
                </div>
              </div>
              <div className="profile-bio">{t('preview.bio')}</div>
              <div className="card-rule" />
              <div className="work-heading">
                <span>{t('preview.selectedWork')}</span>
                <span className="work-count">01 — 03</span>
              </div>
              <div className="project-row">
                <div className="project-art art-one">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="project-copy">
                  <b>{t('preview.projectOne')}</b>
                  <small>{t('preview.projectCategory')}</small>
                </div>
                <ArrowUpRight className="project-arrow" size={15} />
              </div>
              <div className="project-row">
                <div className="project-art art-two">
                  <span />
                  <span />
                </div>
                <div className="project-copy">
                  <b>{t('preview.projectTwo')}</b>
                  <small>{t('preview.projectCategoryTwo')}</small>
                </div>
                <ArrowUpRight className="project-arrow" size={15} />
              </div>
              <div className="card-bottom">
                <span className="mini-brand">{t('preview.footer')}</span>
                <span className="card-link">
                  {t('preview.view')} <ArrowRight size={12} />
                </span>
              </div>
            </div>
            <div className="floating-note note-bottom">
              <span className="share-symbol">↗</span>
              <span>{t('preview.noteBottom')}</span>
            </div>
            <div className="decor-star" aria-hidden="true">
              ✳
            </div>
          </div>
        </section>

        <section id="how" className="process-section px-5 py-16 sm:px-9 sm:py-20 lg:px-16">
          <div className="mx-auto max-w-[1280px]">
            <div className="section-heading">
              <div>
                <div className="eyebrow">{t('process.eyebrow')}</div>
                <h2>{t('process.title')}</h2>
              </div>
              <p>{t('process.description')}</p>
            </div>
            <div className="process-grid">
              {['build', 'review', 'share'].map((item, index) => (
                <article className="process-card" key={item}>
                  <div className="step-number">0{index + 1}</div>
                  <div className={`step-art step-art-${item}`} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <h3>{t(`process.${item}Title`)}</h3>
                  <p>{t(`process.${item}Description`)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="principles"
          className="principles-section mx-auto grid max-w-[1280px] gap-8 px-5 py-16 sm:px-9 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-16 lg:py-28"
        >
          <div>
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              {t('principles.eyebrow')}
            </div>
            <h2 className="principles-title">
              {t('principles.titleA')}
              <br />
              <span>{t('principles.titleB')}</span>
            </h2>
          </div>
          <div className="principles-copy">
            <p>{t('principles.description')}</p>
            <div className="principle-points">
              <div>
                <span>01</span>
                {t('principles.pointOne')}
              </div>
              <div>
                <span>02</span>
                {t('principles.pointTwo')}
              </div>
              <div>
                <span>03</span>
                {t('principles.pointThree')}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer mx-auto flex max-w-[1440px] flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-9 lg:px-16">
        <a href="#top" className="mini-brand">
          <span className="brand-mark small">
            <span />
            <span />
            <span />
            <span />
          </span>
          foliohub
        </a>
        <p>{t('footer.copy')}</p>
        <a href="#top" className="back-top">
          {t('footer.back')} ↑
        </a>
      </footer>
    </div>
  )
}

export default HomePage
