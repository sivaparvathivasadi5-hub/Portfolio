import { useQuery } from '@tanstack/react-query'
import { getPublicPortfolio, getPublicProjects } from '@/services/publicPortfolio.js'
import { filterPublicPortfolio, isPortfolioPublished } from '@/utils/publicPortfolio.js'

export function usePublicPortfolio(slug) {
  return useQuery({
    queryKey: ['public-portfolio', slug],
    enabled: Boolean(slug),
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await getPublicPortfolio(slug, signal)
      const result = response?.portfolio || response
      if (!isPortfolioPublished(result)) return { hidden: true }
      let projects = result.projects
      if (!Array.isArray(projects)) {
        const page = await getPublicProjects(slug, signal)
        projects = Array.isArray(page) ? page : page?.items || page?.projects || []
      }
      return filterPublicPortfolio({ ...result, projects })
    },
  })
}
