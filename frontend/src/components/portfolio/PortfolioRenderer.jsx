import { useTranslation } from 'react-i18next'
import { ArrowUpRight, MapPin } from 'lucide-react'
import { isSafeHttpUrl, toSafeMailto } from '@/utils/validators/portfolio.js'
import PublicContactForm from './PublicContactForm.jsx'

function ExternalLink({ href, children }) {
  const safe = isSafeHttpUrl(href)
  if (!safe) return null
  return (
    <a
      className="font-semibold text-leaf-700 underline decoration-leaf-300 underline-offset-4 hover:decoration-leaf-700"
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <ArrowUpRight className="ml-1 inline" size={14} aria-hidden="true" />
    </a>
  )
}

function Section({ id, title, children }) {
  if (!children) return null
  return (
    <section id={id} className="scroll-mt-24 border-t border-line py-10 sm:py-14">
      <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  )
}

export default function PortfolioRenderer({
  portfolio,
  publicUrl,
  onResumeDownload,
  preview = false,
}) {
  const { t } = useTranslation('public')
  const {
    profile,
    skills = [],
    projects = [],
    experience = [],
    education = [],
    certificates = [],
    socialLinks = [],
  } = portfolio
  const name = profile.name || t('professional')
  const resumeIsPublic =
    profile.resume &&
    (profile.resume.isPublic === true || profile.resume.visibility === 'public') &&
    ['clean', 'complete'].includes(
      String(profile.resume.scanStatus || profile.resume.status || '').toLowerCase(),
    )
  const contactMailto = toSafeMailto(profile.contactEmail)
  const hasHeaderLinks = Boolean(socialLinks.length || resumeIsPublic)
  const description = String(profile.bio || '').trim()
  const anchors = [
    ['skills', skills.length],
    ['projects', projects.length],
    ['experience', experience.length],
    ['education', education.length],
    ['certificates', certificates.length],
    ['contact', profile.contactFormPublic],
  ].filter(([, count]) => count > 0)
  return (
    <article className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-14">
      <nav
        aria-label={t('sections')}
        className="portfolio-section-nav mb-10 flex flex-wrap gap-x-6 gap-y-3 border-b border-line pb-5 text-sm text-muted"
      >
        {anchors.map(([key]) => (
          <a
            key={key}
            className="hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600"
            href={`#${key}`}
          >
            {t(key)}
          </a>
        ))}
      </nav>
      <header className="portfolio-hero relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-soft dark:bg-[#202923] sm:p-10">
        <div
          className="absolute -right-10 -top-16 size-64 rounded-full bg-leaf-100/80 blur-3xl dark:bg-leaf-900/30"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          {profile.avatarUrl && (
            <img
              className="size-24 rounded-3xl object-cover ring-4 ring-white dark:ring-[#202923]"
              src={profile.avatarUrl}
              alt={t('avatarAlt', { name })}
              referrerPolicy="no-referrer"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
              {t('portfolioLabel')}
            </p>
            <h1 className="mt-2 break-words font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {name}
            </h1>
            {profile.headline && (
              <p className="mt-3 break-words text-lg text-muted">{profile.headline}</p>
            )}
            {profile.location && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
                <MapPin size={15} aria-hidden="true" />
                {profile.location}
              </p>
            )}
          </div>
        </div>
        {description && (
          <p className="relative mt-7 max-w-3xl whitespace-pre-line break-words text-base leading-7 text-muted">
            {description}
          </p>
        )}
        {hasHeaderLinks && (
          <div className="relative mt-7 flex flex-wrap items-center gap-4">
            {socialLinks.map((link) => (
              <ExternalLink key={link.id || link._id || link.url} href={link.url}>
                {link.label || link.platform}
              </ExternalLink>
            ))}
            {resumeIsPublic && (
              <button
                onClick={onResumeDownload}
                className="font-semibold text-leaf-700 underline decoration-leaf-300 underline-offset-4 hover:decoration-leaf-700"
              >
                {t('downloadResume')}
              </button>
            )}
          </div>
        )}
      </header>
      <Section
        id="skills"
        title={t('skills')}
        children={
          skills.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <li
                  key={skill.id || skill._id || skill.name}
                  className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium dark:bg-[#202923]"
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          )
        }
      />
      <Section
        id="projects"
        title={t('projects')}
        children={
          projects.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <article
                  key={project.id || project._id || project.title}
                  className="rounded-2xl border border-line bg-white p-5 dark:bg-[#202923]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="break-words text-lg font-bold">{project.title}</h3>
                    {project.featured && (
                      <span className="rounded-full bg-leaf-50 px-3 py-1 text-xs font-semibold text-leaf-800 dark:bg-[#2b3b2d] dark:text-[#dce9dd]">
                        {t('featured')}
                      </span>
                    )}
                  </div>
                  {project.summary && (
                    <p className="mt-2 break-words text-sm font-medium">{project.summary}</p>
                  )}
                  {project.description && (
                    <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">
                      {project.description}
                    </p>
                  )}
                  {(project.technologies || []).length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {(Array.isArray(project.technologies)
                        ? project.technologies
                        : String(project.technologies).split(',')
                      ).map((technology) => (
                        <li
                          key={technology}
                          className="rounded-md bg-canvas px-2 py-1 text-xs text-muted"
                        >
                          {technology}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-4 flex flex-wrap gap-4">
                    {project.url && (
                      <ExternalLink href={project.url}>{t('projectLink')}</ExternalLink>
                    )}
                    {project.githubRepo?.url && (
                      <ExternalLink href={project.githubRepo.url}>{t('repository')}</ExternalLink>
                    )}
                    {project.deployment?.url && (
                      <ExternalLink href={project.deployment.url}>{t('liveProject')}</ExternalLink>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        }
      />
      {['experience', 'education'].map((key) => (
        <Section
          key={key}
          id={key}
          title={t(key)}
          children={
            portfolio[key].length > 0 && (
              <div className="grid gap-4">
                {portfolio[key].map((item) => (
                  <article
                    key={item.id || item._id || `${item.title}-${item.organization}`}
                    className="rounded-2xl border border-line bg-white p-5 dark:bg-[#202923]"
                  >
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    <p className="mt-1 font-medium text-muted">{item.organization}</p>
                    <p className="mt-2 text-sm text-muted">
                      {[item.startDate, item.present ? t('present') : item.endDate]
                        .filter(Boolean)
                        .join(' — ')}
                    </p>
                    {item.description && (
                      <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">
                        {item.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )
          }
        />
      ))}
      <Section
        id="certificates"
        title={t('certificates')}
        children={
          certificates.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2">
              {certificates.map((item) => (
                <li
                  key={item.id || item._id || item.title}
                  className="rounded-2xl border border-line bg-white p-5 dark:bg-[#202923]"
                >
                  <h3 className="font-bold">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {item.issuer}
                    {item.date ? ` · ${item.date}` : ''}
                  </p>
                  {item.credentialUrl && (
                    <p className="mt-3">
                      <ExternalLink href={item.credentialUrl}>{t('credential')}</ExternalLink>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      />
      <footer className="portfolio-footer mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-sm text-muted">
        <span>{t('contactPlaceholder')}</span>
        {contactMailto && (
          <a className="font-semibold text-leaf-700 underline" href={contactMailto}>
            {t('contact')}
          </a>
        )}
      </footer>
      {profile.contactFormPublic && (
        <Section id="contact" title={t('contactFormTitle')}>
          <PublicContactForm
            key={profile.slug}
            slug={profile.slug}
            preview={preview}
            deliveryAvailable={profile.contactDeliveryAvailable}
          />
        </Section>
      )}
      {publicUrl && <p className="sr-only">{publicUrl}</p>}
    </article>
  )
}
