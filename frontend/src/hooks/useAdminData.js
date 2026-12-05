import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createAdminUser,
  getAdminDashboard,
  getAdminReview,
  getAdminReviews,
  getAdminUsers,
  normalizePage,
  updateAdminReview,
  updateAdminUser,
  updateAdminUserStatus,
} from '@/services/admin.js'

export const adminKeys = {
  dashboard: ['admin', 'dashboard'],
  users: (params) => ['admin', 'users', params],
  reviews: (params) => ['admin', 'reviews', params],
  review: (id) => ['admin', 'review', id],
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: adminKeys.dashboard,
    queryFn: ({ signal }) => getAdminDashboard(signal),
  })
}

export function useAdminUsers(params) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: async ({ signal }) =>
      normalizePage(await getAdminUsers(params, signal), params.page, params.pageSize),
    placeholderData: (previous) => previous,
  })
}

export function useAdminReviews(params) {
  return useQuery({
    queryKey: adminKeys.reviews(params),
    queryFn: async ({ signal }) =>
      normalizePage(await getAdminReviews(params, signal), params.page, params.pageSize),
    placeholderData: (previous) => previous,
  })
}

export function useAdminReview(id) {
  return useQuery({
    queryKey: adminKeys.review(id),
    queryFn: ({ signal }) => getAdminReview(id, signal),
    enabled: Boolean(id),
  })
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createAdminUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
  })
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => updateAdminUser(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'users'] })
      const previous = queryClient.getQueriesData({ queryKey: ['admin', 'users'] })
      queryClient.setQueriesData({ queryKey: ['admin', 'users'] }, (page) =>
        page
          ? {
              ...page,
              items: page.items.map((user) =>
                String(user.id || user._id) === String(id) ? { ...user, ...payload } : user,
              ),
            }
          : page,
      )
      return { previous }
    },
    onError: (_error, _variables, context) =>
      context?.previous?.forEach(([key, value]) => queryClient.setQueryData(key, value)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
  })
}

export function useUpdateAdminUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, reason }) => updateAdminUserStatus(id, { status, reason }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'users'] })
      const previous = queryClient.getQueriesData({ queryKey: ['admin', 'users'] })
      queryClient.setQueriesData({ queryKey: ['admin', 'users'] }, (page) =>
        page
          ? {
              ...page,
              items: page.items.map((user) =>
                String(user.id || user._id) === String(id) ? { ...user, status } : user,
              ),
            }
          : page,
      )
      return { previous }
    },
    onError: (_error, _variables, context) =>
      context?.previous?.forEach(([key, value]) => queryClient.setQueryData(key, value)),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: adminKeys.dashboard })
    },
  })
}

export function useUpdateAdminReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => updateAdminReview(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'reviews'] })
      const previous = queryClient.getQueriesData({ queryKey: ['admin', 'reviews'] })
      queryClient.setQueriesData({ queryKey: ['admin', 'reviews'] }, (page) =>
        page
          ? {
              ...page,
              items: page.items.map((review) =>
                String(review.id || review._id) === String(id) ? { ...review, ...payload } : review,
              ),
            }
          : page,
      )
      const previousReview = queryClient.getQueryData(adminKeys.review(id))
      queryClient.setQueryData(adminKeys.review(id), (review) =>
        review ? { ...review, ...payload } : review,
      )
      return { previous, previousReview, id }
    },
    onError: (_error, _variables, context) => {
      context?.previous?.forEach(([key, value]) => queryClient.setQueryData(key, value))
      if (context?.previousReview) {
        queryClient.setQueryData(adminKeys.review(context.id), context.previousReview)
      }
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] })
      queryClient.invalidateQueries({ queryKey: adminKeys.review(variables.id) })
      queryClient.invalidateQueries({ queryKey: adminKeys.dashboard })
    },
  })
}
