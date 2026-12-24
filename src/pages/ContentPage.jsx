import { Link } from 'react-router-dom';
import { usePageContent } from '../hooks/usePageContent';
import { useSeo } from '../hooks/useCommon';
import { useSettings } from '../context/SettingsContext';
import Markdown from '../components/common/Markdown';
import { ErrorState, Skeleton } from '../components/common/Feedback';
import { CONTENT_PAGES } from '../constants';

/** Privacy and Terms: content written by the admin (plain text or Markdown). */
export default function ContentPage({ pageKey }) {
  const meta = CONTENT_PAGES.find((p) => p.key === pageKey);
  const { store } = useSettings();
  const { data, loading, error, refetch, content } = usePageContent(pageKey);
  useSeo({ title: meta?.title, siteName: store.name });

  return (
    <div className="page">
      <div className="container content-page">
        <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>{meta?.title}</span></nav>
        <h1>{meta?.title}</h1>
        <div>
          <div className="info-card">
            {error ? <ErrorState error={error} onRetry={refetch} />
              : loading && !data ? <><Skeleton /><Skeleton /><Skeleton width="70%" /></>
                : content ? <Markdown source={content} />
                  : <p className="muted">This page has not been written yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
