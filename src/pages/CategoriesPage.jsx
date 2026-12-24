import { Link } from 'react-router-dom';
import { useCategories } from '../hooks/useCatalog';
import { useSeo } from '../hooks/useCommon';
import { useSettings } from '../context/SettingsContext';
import { CategoryGrid } from '../components/product/CategoryCard';
import { ErrorState, Skeleton } from '../components/common/Feedback';
import EmptyState from '../components/common/EmptyState';

export default function CategoriesPage() {
  const { store } = useSettings();
  const { data, loading, error, refetch } = useCategories();
  useSeo({ title: 'Categories', siteName: store.name });

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Categories</span></nav>
        <div className="page-header"><div><p className="eyebrow">Browse</p><h1>Categories</h1></div></div>
        {error ? <ErrorState error={error} onRetry={refetch} />
          : loading && !data ? <Skeleton height={240} />
            : !data?.length ? <EmptyState title="No categories yet" actionLabel="Browse all products" actionTo="/products" />
              : <CategoryGrid categories={data} />}
      </div>
    </div>
  );
}
