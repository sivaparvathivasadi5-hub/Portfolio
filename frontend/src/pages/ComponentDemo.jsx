import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePreferences } from '@/context/PreferencesContext.jsx'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  FileDropzone,
  Input,
  LanguageSwitcher,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Table,
  Tabs,
  Textarea,
  ThemeToggle,
  useToast,
} from '@/components/ui/index.js'

export default function ComponentDemo() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { togglePseudoLanguage, isPseudoLocale } = usePreferences()
  const [modal, setModal] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [page, setPage] = useState(1)
  return (
    <main
      id="main"
      className="mx-auto max-w-6xl space-y-8 px-5 py-10 text-ink dark:text-[#edf2ec] sm:px-8"
    >
      <header>
        <p className="text-xs font-bold uppercase tracking-[.15em] text-leaf-600">
          {t('demo.eyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('demo.title')}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t('demo.description')}</p>
      </header>
      <Card title={t('demo.actions')}>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() =>
              showToast({ title: t('demo.toastTitle'), description: t('demo.toastDescription') })
            }
          >
            {t('demo.showToast')}
          </Button>
          <Button variant="secondary" onClick={() => setModal(true)}>
            {t('demo.openModal')}
          </Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>
            {t('demo.openDrawer')}
          </Button>
          <Button variant="danger" onClick={() => setConfirm(true)}>
            {t('demo.confirm')}
          </Button>
          <ThemeToggle />
          <LanguageSwitcher />
          {import.meta.env.DEV && (
            <Button variant="secondary" onClick={() => togglePseudoLanguage()}>
              {isPseudoLocale ? t('demo.pseudoOff') : t('demo.pseudoOn')}
            </Button>
          )}
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={t('demo.formControls')}>
          <div className="grid gap-4">
            <Input label={t('demo.inputLabel')} placeholder={t('demo.inputPlaceholder')} />
            <Select label={t('demo.selectLabel')} defaultValue="one">
              <option value="one">{t('demo.optionOne')}</option>
              <option value="two">{t('demo.optionTwo')}</option>
            </Select>
            <Textarea label={t('demo.textareaLabel')} placeholder={t('demo.textareaPlaceholder')} />
            <FileDropzone
              label={t('demo.fileLabel')}
              hint={t('demo.fileHint')}
              accept=".pdf,.png,.jpg"
            />
          </div>
        </Card>
        <Card title={t('demo.status')}>
          <div className="flex flex-wrap gap-2">
            <Badge>{t('demo.badgeNeutral')}</Badge>
            <Badge tone="success">{t('demo.badgeSuccess')}</Badge>
            <Badge tone="warning">{t('demo.badgeWarning')}</Badge>
            <Badge tone="danger">{t('demo.badgeDanger')}</Badge>
          </div>
          <div className="mt-6">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="mt-3 h-16" />
          </div>
        </Card>
      </div>
      <Card title={t('demo.table')}>
        <Table
          caption={t('demo.tableCaption')}
          columns={[
            { key: 'name', label: t('demo.columnName') },
            { key: 'status', label: t('demo.columnStatus') },
          ]}
          rows={[
            { id: 1, name: t('demo.rowOne'), status: t('demo.badgeSuccess') },
            { id: 2, name: t('demo.rowTwo'), status: t('demo.badgeWarning') },
          ]}
        />
        <div className="mt-4">
          <Pagination
            page={page}
            pageCount={3}
            onPageChange={setPage}
            label={t('demo.pagination')}
            previousLabel={t('demo.previous')}
            nextLabel={t('demo.next')}
          />
        </div>
      </Card>
      <Card title={t('demo.tabs')}>
        <Tabs
          label={t('demo.tabs')}
          tabs={[
            { label: t('demo.tabOne'), content: t('demo.tabOneContent') },
            { label: t('demo.tabTwo'), content: t('demo.tabTwoContent') },
          ]}
        />
      </Card>
      <Card title={t('demo.emptyState')}>
        <EmptyState
          title={t('demo.emptyTitle')}
          description={t('demo.emptyDescription')}
          action={<Button variant="secondary">{t('demo.emptyAction')}</Button>}
        />
      </Card>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={t('demo.modalTitle')}
        labelledBy="demo-modal-title"
      >
        <p className="text-sm text-muted">{t('demo.modalDescription')}</p>
        <Button className="mt-5" onClick={() => setModal(false)}>
          {t('demo.close')}
        </Button>
      </Modal>
      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        title={t('demo.drawerTitle')}
        labelledBy="demo-drawer-title"
      >
        <p className="text-sm text-muted">{t('demo.drawerDescription')}</p>
      </Drawer>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => setConfirm(false)}
        title={t('demo.confirmTitle')}
        message={t('demo.confirmDescription')}
        confirmLabel={t('demo.confirm')}
        cancelLabel={t('demo.cancel')}
      />
    </main>
  )
}
