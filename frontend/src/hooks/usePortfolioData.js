import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  checkSlugAvailability,
  createPortfolioItem,
  deletePortfolioItem,
  getMyProfile,
  getPortfolioItem,
  getPortfolioItems,
  normalizePortfolioPage,
  updateMyProfile,
  updatePortfolioItem,
} from '@/services/portfolio.js'

export const portfolioKeys = {
  profile: ['portfolio', 'profile'],
  items: (resource, params = {}) => ['portfolio', resource, params],
  item: (resource, id) => ['portfolio', resource, 'item', id],
  slug: (slug) => ['portfolio', 'slug', slug],
}

export function useMyProfile() {
  return useQuery({
    queryKey: portfolioKeys.profile,
    queryFn: ({ signal }) => getMyProfile(signal),
  })
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateMyProfile,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: portfolioKeys.profile })
      const previous = queryClient.getQueryData(portfolioKeys.profile)
      queryClient.setQueryData(portfolioKeys.profile, (profile) =>
        profile ? { ...profile, ...payload } : profile,
      )
      return { previous }
    },
    onError: (_error, _payload, context) =>
      queryClient.setQueryData(portfolioKeys.profile, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: portfolioKeys.profile }),
  })
}

export function usePortfolioItems(resource, params = { page: 1, pageSize: 20 }) {
  return useQuery({
    queryKey: portfolioKeys.items(resource, params),
    queryFn: async ({ signal }) =>
      normalizePortfolioPage(
        await getPortfolioItems(resource, params, signal),
        params.page,
        params.pageSize,
      ),
    placeholderData: (previous) => previous,
  })
}

export function usePortfolioItem(resource, id) {
  return useQuery({
    queryKey: portfolioKeys.item(resource, id),
    queryFn: ({ signal }) => getPortfolioItem(resource, id, signal),
    enabled: Boolean(id),
  })
}

export function useSlugAvailability(slug, enabled) {
  return useQuery({
    queryKey: portfolioKeys.slug(slug),
    queryFn: ({ signal }) => checkSlugAvailability(slug, signal),
    enabled: Boolean(enabled && slug),
    retry: false,
    staleTime: 15000,
  })
}

function restoreQueries(queryClient, context) {
  context?.previous?.forEach(([key, value]) => queryClient.setQueryData(key, value))
}

export function useCreatePortfolioItem(resource) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload) => createPortfolioItem(resource, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['portfolio', resource] }),
  })
}

export function useUpdatePortfolioItem(resource) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => updatePortfolioItem(resource, id, payload),
    onMutate: async ({ id, payload }) => {
      const key = ['portfolio', resource]
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueriesData({ queryKey: key })
      queryClient.setQueriesData({ queryKey: key }, (page) =>
        page
          ? {
              ...page,
              items: page.items.map((item) =>
                String(item.id || item._id) === String(id) ? { ...item, ...payload } : item,
              ),
            }
          : page,
      )
      return { previous }
    },
    onError: (_error, _variables, context) => restoreQueries(queryClient, context),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['portfolio', resource] }),
  })
}

export function useDeletePortfolioItem(resource) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => deletePortfolioItem(resource, id),
    onMutate: async (id) => {
      const key = ['portfolio', resource]
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueriesData({ queryKey: key })
      queryClient.setQueriesData({ queryKey: key }, (page) =>
        page
          ? {
              ...page,
              items: page.items.filter((item) => String(item.id || item._id) !== String(id)),
              total: Math.max(0, page.total - 1),
            }
          : page,
      )
      return { previous }
    },
    onError: (_error, _id, context) => restoreQueries(queryClient, context),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['portfolio', resource] }),
  })
}

export function useReorderSkills() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ items, startOrder = 0 }) =>
      Promise.all(
        items.map((item, index) =>
          updatePortfolioItem('skills', item.id || item._id, { order: startOrder + index }),
        ),
      ),
    onMutate: async ({ items, startOrder = 0 }) => {
      const key = ['portfolio', 'skills']
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueriesData({ queryKey: key })
      queryClient.setQueriesData({ queryKey: key }, (page) =>
        page
          ? {
              ...page,
              items: items.map((item, index) => ({ ...item, order: startOrder + index })),
            }
          : page,
      )
      return { previous }
    },
    onError: (_error, _items, context) => restoreQueries(queryClient, context),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['portfolio', 'skills'] }),
  })
}
