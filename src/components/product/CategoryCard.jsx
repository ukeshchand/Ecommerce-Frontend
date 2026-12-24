import { Link } from 'react-router-dom';

export default function CategoryCard({ category }) {
  return (
    <Link to={`/categories/${category.slug}`} className="category-card">
      <div className="category-card-image">
        {category.imageUrl
          ? <img src={category.imageUrl} alt="" loading="lazy" />
          : <span className="category-card-initial" aria-hidden="true">{category.name.charAt(0)}</span>}
      </div>
      <div className="category-card-body">
        <h3>{category.name} <span className="category-card-arrow" aria-hidden="true">→</span></h3>
        {typeof category.productCount === 'number' && (
          <p className="muted">{category.productCount} product{category.productCount === 1 ? '' : 's'}</p>
        )}
      </div>
    </Link>
  );
}

export function CategoryGrid({ categories }) {
  return (
    <div className="category-grid">
      {categories.map((c) => <CategoryCard key={c.id} category={c} />)}
    </div>
  );
}
