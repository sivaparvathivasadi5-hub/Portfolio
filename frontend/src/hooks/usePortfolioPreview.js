import { useQuery } from '@tanstack/react-query'
import { getMyProfile, getPortfolioItems, normalizePortfolioPage } from '@/services/portfolio.js'

const resources = ['skills', 'projects', 'experience', 'education', 'certificates', 'socialLinks']

export function usePortfolioPreview() {
  return useQuery({
    queryKey: ['portfolio-preview'],
    queryFn: async ({ signal }) => {
      const [rawProfile, ...results] = await Promise.all([
        getMyProfile(signal),
        ...resources.map((resource) =>
          getPortfolioItems(resource, { page: 1, pageSize: 100 }, signal),
        ),
      ])
      const profile = rawProfile?.profile || rawProfile?.user || rawProfile || {}
      const collections = Object.fromEntries(
        resources.map((resource, index) => [
          resource,
          normalizePortfolioPage(results[index], 1, 100).items,
        ]),
      )
      return { profile, collections }
    },
  })
}
