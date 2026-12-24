import { Link } from 'react-router-dom';
import ProductListing from '../components/product/ProductListing';
import { useSeo } from '../hooks/useCommon';
import { useSettings } from '../context/SettingsContext';

export default function ProductsPage() {
  const { store } = useSettings();
  useSeo({ title: 'Shop', siteName: store.name });

  return (
    <div className="page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Products</span></nav>
        <div className="page-header"><div><p className="eyebrow">Shop</p><h1>All products</h1></div></div>
        <ProductListing />
      </div>
    </div>
  );
}
