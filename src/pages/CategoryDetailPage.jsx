import { Link, useParams } from 'react-router-dom';
import { catalogApi } from '../api/storefront';
import { useApiQuery } from '../hooks/useApiQuery';
import { useSeo } from '../hooks/useCommon';
import { useSettings } from '../context/SettingsContext';
import ProductListing from '../components/product/ProductListing';
import { ErrorState, Skeleton } from '../components/common/Feedback';

export default function CategoryDetailPage() {
  const { slug } = useParams();
  const { store } = useSettings();
  const { data: category, loading, error, refetch } = useApiQuery(['category', slug], (o) => catalogApi.category(slug, o), { staleTime: 60 * 1000 });
  useSeo({ title: category?.metaTitle || category?.name, description: category?.metaDescription || category?.description, siteName: store.name });

  if (error) return <div className="page"><div className="container"><ErrorState error={error} onRetry={refetch} /></div></div>;

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span><Link to="/categories">Categories</Link><span>/</span><span>{category?.name || '…'}</span>
        </nav>
        {loading && !category ? <Skeleton height={120} /> : (
          <div className="category-hero">
            {category.imageUrl && <img src={category.imageUrl} alt="" className="category-hero-image" />}
            <div>
              <p className="eyebrow">Category</p>
              <h1>{category.name}</h1>
              {category.description && <p className="muted section-lead pre-line">{category.description}</p>}
            </div>
          </div>
        )}
        <ProductListing fixedCategory={slug} />
      </div>
    </div>
  );
}
