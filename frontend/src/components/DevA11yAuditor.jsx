import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import i18n from '@/i18n/index.js'

export default function DevA11yAuditor() {
  const { pathname } = useLocation()
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      const { default: axe } = await import('axe-core')
      if (!active) return
      const results = await axe.run(document.body, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      })
      if (active && results.violations.length) {
        console.groupCollapsed(`[a11y] ${results.violations.length} issue(s) at ${pathname}`)
        results.violations.forEach((violation) => console.warn(violation.id, violation))
        console.groupEnd()
      }
      if (active && i18n.resolvedLanguage === 'en-XA') {
        const overflowing = [...document.querySelectorAll('body *')].filter((element) => {
          const box = element.getBoundingClientRect()
          return element.scrollWidth > element.clientWidth + 1 || box.right > window.innerWidth + 1
        })
        if (overflowing.length) console.warn('[pseudo-locale] Possible text overflow:', overflowing)
      }
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [pathname])
  return null
}
