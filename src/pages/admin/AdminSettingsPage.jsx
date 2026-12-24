import { useState } from 'react';
import { adminSettingsApi } from '../../api/admin';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useUrlFilters } from '../../hooks/useCommon';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader } from '../../components/admin/AdminUi';
import SettingsGroupForm from '../../components/admin/SettingsGroupForm';
import { SingleImagePicker } from '../../components/common/ImagePicker';
import { ConfirmDialog } from '../../components/common/Modal';
import { ErrorState, Skeleton } from '../../components/common/Feedback';
import { SETTINGS_GROUPS } from './settingsConfig';

/** Logo uses its own endpoints: POST /admin/settings/logo (multipart field `logo`) and DELETE. */
function LogoManager({ logoUrl, onChanged }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const upload = useAction((f) => adminSettingsApi.uploadLogo(f));
  const remove = useAction(() => adminSettingsApi.removeLogo());

  const doUpload = async () => {
    try {
      const { data, message } = await upload.run(file);
      toast.success(message || 'Logo uploaded');
      setFile(null);
      onChanged(data);
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <section className="admin-panel admin-panel-pad form-stack" aria-labelledby="logo-title">
      <h2 id="logo-title" className="panel-title">Store logo</h2>
      <SingleImagePicker label="Logo" currentUrl={logoUrl} file={file} onChange={setFile} onRemoveCurrent={() => setConfirming(true)} removing={remove.pending} />
      {file && <button type="button" className="btn btn-primary btn-sm" onClick={doUpload} disabled={upload.pending}>{upload.pending ? 'Uploading…' : 'Upload logo'}</button>}
      <ConfirmDialog
        open={confirming}
        title="Remove the store logo?"
        message="The store name will be shown instead."
        confirmLabel="Remove logo"
        danger
        busy={remove.pending}
        onClose={() => setConfirming(false)}
        onConfirm={async () => {
          try {
            const { data, message } = await remove.run();
            toast.success(message || 'Logo removed');
            setConfirming(false);
            onChanged(data && typeof data === 'object' ? data : null);
          } catch (err) {
            toast.error(err);
            setConfirming(false);
          }
        }}
      />
    </section>
  );
}

export default function AdminSettingsPage() {
  const { filters, setFilters } = useUrlFilters();
  const active = SETTINGS_GROUPS.find((g) => g.key === filters.tab) || SETTINGS_GROUPS[0];
  const { data, loading, error, refetch, setData } = useApiQuery(['admin', 'settings'], (o) => adminSettingsApi.get(o));

  const publicChanged = () => {
    invalidateQueries(['settings']);
    invalidateQueries(['home']);
    invalidateQueries(['page']);
  };

  const onGroupSaved = (groupKey, groupData) => {
    setData((prev) => ({ ...prev, [groupKey]: { ...prev?.[groupKey], ...groupData } }));
    publicChanged();
  };

  const onLogoChanged = (storeGroup) => {
    // Upload returns the store group; delete may return nothing, so reload in that case.
    if (storeGroup && 'logoUrl' in storeGroup) setData((prev) => ({ ...prev, store: { ...prev.store, ...storeGroup } }));
    else refetch();
    publicChanged();
  };

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="Configuration" title="Store settings" description="Each section saves separately and only sends the fields you changed." />
      <div className="settings-layout">
        <nav className="settings-tabs" aria-label="Settings sections">
          {SETTINGS_GROUPS.map((g) => (
            <button type="button" key={g.key} className={g.key === active.key ? 'active' : ''} aria-current={g.key === active.key ? 'page' : undefined} onClick={() => setFilters({ tab: g.key })}>
              {g.title}
            </button>
          ))}
        </nav>
        <div className="form-stack">
          {error ? <ErrorState error={error} onRetry={refetch} />
            : loading || !data ? <Skeleton height={320} />
              : (
                <>
                  <section className="admin-panel admin-panel-pad" aria-labelledby="group-title">
                    <h2 id="group-title" className="panel-title">{active.title}</h2>
                    <p className="muted" style={{ marginBottom: 18 }}>{active.description}</p>
                    {/* Re-key on load so the form starts from the server's values. */}
                    <SettingsGroupForm key={`${active.key}-${JSON.stringify(data[active.key])}`} group={active} initial={data[active.key]} onSaved={onGroupSaved} />
                  </section>
                  {active.key === 'store' && <LogoManager logoUrl={data.store?.logoUrl} onChanged={onLogoChanged} />}
                </>
              )}
        </div>
      </div>
    </div>
  );
}
