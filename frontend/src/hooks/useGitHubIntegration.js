import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  checkProjectDeployment,
  createProjectDeployment,
  deleteProjectDeployment,
  getGitHubProfile,
  getGitHubRepositories,
  getProjectDeployments,
  normalizeDeploymentList,
  normalizeRepositoryPage,
  syncGitHubRepositories,
  updateProjectDeployment,
} from '@/services/integrations.js'
import { updatePortfolioItem } from '@/services/portfolio.js'

export const integrationKeys = {
  githubProfile: (username) => ['integrations', 'github', 'profile', username],
  githubRepos: (username) => ['integrations', 'github', 'repos', username],
  deployments: (projectId) => ['projects', projectId, 'deployments'],
}

export function useGitHubProfile(username, enabled = true) {
  return useQuery({
    queryKey: integrationKeys.githubProfile(username),
    queryFn: ({ signal }) => getGitHubProfile(username, signal),
    enabled: Boolean(enabled && username),
    retry: false,
  })
}

export function useGitHubRepositories(username, enabled = true) {
  return useQuery({
    queryKey: integrationKeys.githubRepos(username),
    queryFn: async ({ signal }) =>
      normalizeRepositoryPage(await getGitHubRepositories(username, signal)),
    enabled: Boolean(enabled && username),
    retry: false,
  })
}

export function useSyncGitHub() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: syncGitHubRepositories,
    onSuccess: (_result, variables) => {
      if (variables?.username) {
        queryClient.invalidateQueries({ queryKey: integrationKeys.githubRepos(variables.username) })
        queryClient.invalidateQueries({
          queryKey: integrationKeys.githubProfile(variables.username),
        })
      }
    },
  })
}

export function useProjectDeployments(projectId) {
  return useQuery({
    queryKey: integrationKeys.deployments(projectId),
    queryFn: async ({ signal }) =>
      normalizeDeploymentList(await getProjectDeployments(projectId, signal)),
    enabled: Boolean(projectId),
    retry: false,
  })
}

function useDeploymentMutation(projectId, mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (variables) => mutationFn(projectId, variables),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: integrationKeys.deployments(projectId) }),
  })
}

export function useCreateDeployment(projectId) {
  return useDeploymentMutation(projectId, createProjectDeployment)
}

export function useUpdateDeployment(projectId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ deploymentId, payload }) =>
      updateProjectDeployment(projectId, deploymentId, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: integrationKeys.deployments(projectId) }),
  })
}

export function useDeleteDeployment(projectId) {
  return useDeploymentMutation(projectId, deleteProjectDeployment)
}

export function useCheckDeployment(projectId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (deploymentId) => checkProjectDeployment(projectId, deploymentId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: integrationKeys.deployments(projectId) }),
  })
}

export function useAttachRepository() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ projectId, repository }) =>
      updatePortfolioItem('projects', projectId, { githubRepo: repository }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['portfolio', 'projects'] }),
  })
}
