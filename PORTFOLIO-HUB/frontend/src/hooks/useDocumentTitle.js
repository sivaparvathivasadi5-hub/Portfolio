import { useEffect } from 'react'
export default function useDocumentTitle(title) { useEffect(() => { document.title = title ? `${title} | Portfolio Hub` : 'Portfolio Hub' }, [title]) }
