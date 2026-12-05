import React, { useEffect } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Button, Card, Input, Select, Skeleton, Textarea, useToast } from '@/components/ui/index.js'
import {
  useCreatePortfolioItem,
  usePortfolioItem,
  useUpdatePortfolioItem,
} from '@/hooks/usePortfolioData.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { projectSchema, sanitizeDescription } from '@/utils/validators/portfolio.js'
import { PortfolioLoadError } from './UserStates.jsx'
import DeploymentEditor from './DeploymentEditor.jsx'
import { isSafeHttpUrl } from '@/utils/validators/portfolio.js'
import { useProjectDeployments } from '@/hooks/useGitHubIntegration.js'
import ImageCropUpload from '@/components/documents/ImageCropUpload.jsx'
import { getDocumentId } from '@/utils/documents.js'

const emptyProject = {
  title: '',
  summary: '',
  description: '',
  technologies: '',
  status: 'in_progress',
  featured: false,
  isPublic: false,
  url: '',
  coverDocumentId: '',
}

export default function ProjectEditorPage() {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const routeProject = location.state?.project
  const query = usePortfolioItem('projects', id)
  const project = query.data?.project || query.data?.item || query.data || routeProject
  const createMutation = useCreatePortfolioItem('projects')
  const updateMutation = useUpdatePortfolioItem('projects')
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(projectSchema), defaultValues: emptyProject })
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))

  useEffect(() => {
    if (!id || project)
      reset({
        ...emptyProject,
        ...project,
        technologies: Array.isArray(project?.technologies) ? project.technologies.join(', ') : '',
        isPublic: project?.isPublic === true || project?.visibility === 'public',
        coverDocumentId:
          project?.coverDocumentId ||
          project?.coverDocument?.id ||
          project?.coverDocument?._id ||
          '',
      })
  }, [id, project, reset])

  const save = async (values) => {
    const payload = { ...values, description: sanitizeDescription(values.description) }
    try {
      if (id) await updateMutation.mutateAsync({ id, payload })
      else await createMutation.mutateAsync(payload)
      showToast({ title: t('projectSaved'), tone: 'success' })
      navigate('/app/projects', { replace: true })
    } catch (error) {
      for (const field of ['title', 'summary', 'description', 'url']) {
        if (error.fieldErrors?.[field]) setError(field, { message: t('serverFieldError') })
      }
      if (error.status === 404) showToast({ title: t('projectNotFound'), tone: 'error' })
      else if (error.status === 403) showToast({ title: t('requestFailed'), tone: 'error' })
      else showToast({ title: t('projectSaveError'), tone: 'error' })
    }
  }
  const watched = watch()
  const projectId = id || project?.id || project?._id
  const deploymentsQuery = useProjectDeployments(projectId)
  const repository = project?.githubRepo || project?.repository
  const repoUrl = isSafeHttpUrl(repository?.url || repository?.html_url || '')
  const projectUrl = isSafeHttpUrl(watched.url || '')

  if (id && query.isLoading && !routeProject)
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  if (id && query.isError && !routeProject)
    return <PortfolioLoadError onRetry={() => query.refetch()} />
  if (id && !project)
    return (
      <Card title={t('projectNotFound')} description={t('projectNotFoundDescription')}>
        <Button as={Link} to="/app/projects" variant="secondary" className="mt-4">
          <ArrowLeft size={16} />
          {t('backToProjects')}
        </Button>
      </Card>
    )

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/app/projects"
        className="inline-flex items-center gap-2 text-sm font-semibold text-leaf-700 underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('backToProjects')}
      </Link>
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('projects')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {t(id ? 'editProjectTitle' : 'createProjectTitle')}
        </h1>
      </header>
      <Card>
        <form className="grid gap-5" onSubmit={handleSubmit(save)} noValidate>
          <input type="hidden" {...register('coverDocumentId')} />
          <Input
            label={t('projectTitle')}
            maxLength={120}
            {...register('title')}
            error={errors.title?.message}
          />
          <Input
            label={t('summary')}
            maxLength={280}
            {...register('summary')}
            error={errors.summary?.message}
          />
          <Textarea
            label={t('description')}
            hint={t('descriptionHint')}
            rows={8}
            maxLength={10000}
            {...register('description')}
            error={errors.description?.message}
          />
          <Input
            label={t('technologies')}
            hint={t('technologiesHint')}
            {...register('technologies')}
            error={errors.technologies?.message}
          />
          <Select label={t('projectStatus')} {...register('status')}>
            <option value="in_progress">{t('inProgress')}</option>
            <option value="completed">{t('completed')}</option>
          </Select>
          <Input
            label={t('url')}
            type="url"
            placeholder={t('urlPlaceholder')}
            {...register('url')}
            error={errors.url?.message}
          />
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-leaf-700" {...register('featured')} />
            {t('featured')}
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-leaf-700" {...register('isPublic')} />
            {t('publicItem')}
          </label>
          <div className="rounded-xl border border-line p-4">
            <p className="mb-3 font-medium">{t('coverImage')}</p>
            <ImageCropUpload
              type="project-cover"
              aspectRatio={16 / 9}
              documentId={project?.coverDocumentId || getDocumentId(project?.coverDocument)}
              label={t('chooseCoverImage')}
              hint={t('coverCropHint')}
              onUploaded={(document) =>
                setValue('coverDocumentId', getDocumentId(document) || '', { shouldDirty: true })
              }
            />
          </div>
          <Card title={t('projectPreview')} description={t('projectPreviewDescription')}>
            <h2 className="break-words text-xl font-semibold">
              {watched.title || t('projectTitle')}
            </h2>
            {watched.summary && (
              <p className="mt-2 break-words text-sm leading-6 text-muted">{watched.summary}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              {projectUrl && (
                <a
                  className="inline-flex items-center gap-2 text-sm font-semibold text-leaf-700 underline"
                  href={projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('projectLink')}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
              {repoUrl && (
                <a
                  className="inline-flex items-center gap-2 break-all text-sm font-semibold text-leaf-700 underline"
                  href={repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {repository.fullName || repository.name || t('githubRepository')}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
              {!repoUrl && <p className="text-sm text-muted">{t('noRepositoryAttached')}</p>}
            </div>
            {deploymentsQuery.data?.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
                {deploymentsQuery.data.map((deployment) => {
                  const deploymentUrl = isSafeHttpUrl(deployment.url)
                  return (
                    <li key={deployment.id || deployment._id}>
                      {deploymentUrl ? (
                        <a
                          className="inline-flex items-center gap-2 break-all text-sm font-semibold text-leaf-700 underline"
                          href={deploymentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t(`environment.${deployment.environment}`, {
                            defaultValue: deployment.environment,
                          })}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-sm text-muted">{t('invalidRepositoryUrl')}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
          <div className="flex justify-end gap-2">
            <Button as={Link} to="/app/projects" variant="secondary">
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? t('saving')
                : t('saveProject')}
            </Button>
          </div>
        </form>
      </Card>
      {id && <DeploymentEditor projectId={projectId} />}
      {!id && (
        <p className="rounded-xl bg-canvas p-4 text-sm leading-6 text-muted">
          {t('deploymentsAfterSave')}
        </p>
      )}
    </div>
  )
}
