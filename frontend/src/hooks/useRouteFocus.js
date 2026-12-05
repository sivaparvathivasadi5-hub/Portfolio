import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

export function RouteFocusManager() {
  const { pathname } = useLocation()
  const previousPathname = useRef(pathname)
  useEffect(() => {
    if (previousPathname.current === pathname) return undefined
    previousPathname.current = pathname
    const focusMain = () => {
      const main = document.querySelector('main#main')
      if (!main) return false
      main.setAttribute('tabindex', '-1')
      main.focus({ preventScroll: true })
      return true
    }
    if (focusMain()) return undefined
    const observer = new MutationObserver(() => {
      if (focusMain()) observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname])
  return null
}
