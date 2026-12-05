import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getAdminAnalytics,
  getAdminAuditLogs,
  getMyAnalytics,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  requestMyAccountDeletion,
  requestMyDataExport,
} from '@/services/phase10.js'
import { normalizePage } from '@/services/admin.js'
import { useAuth } from '@/context/AuthContext.jsx'

export const phase10Keys = {
  userAnalytics: (userId, range) => ['user', userId, 'analytics', range],
  adminAnalytics: (userId, range) => ['admin', userId, 'analytics', range],
  auditLogs: (userId, params) => ['admin', userId, 'audit-logs', params],
  notifications: (identity, params) => ['notifications', identity, params],
}

export function useMyAnalytics(range) {
  const { user } = useAuth()
  const userId = user?.id || user?._id || 'authenticated'
  return useQuery({
    queryKey: phase10Keys.userAnalytics(userId, range),
    queryFn: ({ signal }) => getMyAnalytics(range, signal),
  })
}

export function useAdminAnalytics(range) {
  const { user } = useAuth()
  const userId = user?.id || user?._id || 'authenticated-admin'
  return useQuery({
    queryKey: phase10Keys.adminAnalytics(userId, range),
    queryFn: ({ signal }) => getAdminAnalytics(range, signal),
  })
}

export function useAdminAuditLogs(params) {
  const { user } = useAuth()
  const userId = user?.id || user?._id || 'authenticated-admin'
  return useQuery({
    queryKey: phase10Keys.auditLogs(userId, params),
    queryFn: async ({ signal }) =>
      normalizePage(await getAdminAuditLogs(params, signal), params.page, params.pageSize),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === userId ? previous : undefined,
  })
}

export function useNotifications(params) {
  const { user } = useAuth()
  const identity = `${user?.role || 'user'}:${user?.id || user?._id || 'authenticated'}`
  return useQuery({
    queryKey: phase10Keys.notifications(identity, params),
    queryFn: async ({ signal }) => {
      const result = await getNotifications(params, signal)
      const page = normalizePage(result, params.page, params.pageSize)
      const unreadCount = Number(result?.unreadCount ?? result?.summary?.unreadCount)
      return {
        ...page,
        unreadCount: Number.isFinite(unreadCount) && unreadCount >= 0 ? unreadCount : null,
      }
    },
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === identity ? previous : undefined,
    staleTime: 30_000,
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export function useRequestMyDataExport() {
  return useMutation({ mutationFn: requestMyDataExport })
}

export function useRequestMyAccountDeletion() {
  return useMutation({ mutationFn: requestMyAccountDeletion })
}
